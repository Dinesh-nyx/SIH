#!/usr/bin/env python3
"""
raster_to_3d.py
Create a 3D mesh (GLB/PLY/OBJ) from a risk GeoTIFF + DEM (+ optional RGB).
Outputs: output.glb (textured if rgb provided), output.ply, and a preview PNG.

This script automates the conversion of landslide risk predictions into 3D meshes
suitable for AR/Web viewing, combining elevation data with risk visualization.

Usage:
  python raster_to_3d.py --risk risk.tif --dem dem.tif --rgb rgb.tif --out munnar_risk.glb --max-vertices 200000
  
Example:
  python raster_to_3d.py --risk data/forecasts/munnar_risk.tif --dem data/dem/munnar_dem.tif --out data/3d/munnar_risk.glb --downsample 2 --max-vertices 120000 --zscale 1.2
"""

import argparse
import os
import sys
from pathlib import Path
import rasterio
from rasterio.warp import calculate_default_transform, reproject, Resampling
import numpy as np
import trimesh
from PIL import Image
import matplotlib.pyplot as plt
from matplotlib import cm
from scipy import ndimage
import json

def read_resample_stack(ref_path, src_path, resampling=Resampling.bilinear):
    """Resample src_path to match ref_path grid and return array and transform"""
    with rasterio.open(ref_path) as ref:
        dst_transform = ref.transform
        dst_crs = ref.crs
        dst_width = ref.width
        dst_height = ref.height

    with rasterio.open(src_path) as src:
        dst = np.empty((dst_height, dst_width), dtype=src.dtypes[0])
        reproject(
            source=rasterio.band(src, 1),
            destination=dst,
            src_transform=src.transform,
            src_crs=src.crs,
            dst_transform=dst_transform,
            dst_crs=dst_crs,
            resampling=resampling
        )
    return dst

def load_aligned(risk_path, dem_path, rgb_path=None):
    """Load and align rasters to the risk raster grid"""
    print(f"Loading risk data from: {risk_path}")
    with rasterio.open(risk_path) as rsrc:
        risk = rsrc.read(1).astype('float32')
        profile = rsrc.profile
        transform = rsrc.transform
        crs = rsrc.crs
        width = rsrc.width
        height = rsrc.height
        bounds = rsrc.bounds

    print(f"Loading DEM data from: {dem_path}")
    dem = read_resample_stack(risk_path, dem_path, Resampling.bilinear)
    
    rgb = None
    if rgb_path and os.path.exists(rgb_path):
        print(f"Loading RGB data from: {rgb_path}")
        # read three bands and stack into H,W,3
        with rasterio.open(rgb_path) as rgb_src:
            # if rgb_src has multiple bands aligned, we resample each band
            bands = []
            for b in (1,2,3):
                arr = np.empty((height, width), dtype=rgb_src.dtypes[0])
                reproject(
                    source=rasterio.band(rgb_src, b),
                    destination=arr,
                    src_transform=rgb_src.transform,
                    src_crs=rgb_src.crs,
                    dst_transform=transform,
                    dst_crs=crs,
                    resampling=Resampling.bilinear
                )
                bands.append(arr)
            rgb = np.stack(bands, axis=-1).astype('uint8')
    else:
        print("No RGB data provided or file not found")

    print(f"Loaded arrays - Risk: {risk.shape}, DEM: {dem.shape}, RGB: {rgb.shape if rgb is not None else 'None'}")
    return risk, dem, rgb, profile, bounds

def create_mesh_from_grid(dem, risk, profile, rgb=None, max_vertices=200000, zscale=1.0, smooth=1):
    """
    Create a 3D mesh from DEM and risk data
    dem, risk: 2D arrays aligned to profile
    Returns a trimesh.Trimesh with vertex colors (RGB)
    """
    h, w = dem.shape
    print(f"Creating mesh from grid: {w}x{h} pixels")
    
    # optionally smooth to remove noise
    if smooth > 0:
        print(f"Applying smoothing with sigma={smooth}")
        dem = ndimage.gaussian_filter(dem, sigma=smooth)
        risk = ndimage.gaussian_filter(risk, sigma=max(0, smooth/2.0))

    # compute x,y coordinates for each pixel center
    transform = profile['transform']  # Affine
    xs = np.arange(w)
    ys = np.arange(h)
    
    # build full grid
    xv, yv = np.meshgrid(xs, ys)
    
    # compute world coordinates for all pixels
    xs_world = transform.c + (xv + 0.5) * transform.a + (yv + 0) * 0
    ys_world = transform.f + (yv + 0.5) * transform.e

    # flatten
    verts_x = xs_world.reshape(-1)
    verts_y = ys_world.reshape(-1)
    verts_z = (dem.reshape(-1)) * zscale

    vertices = np.vstack([verts_x, verts_y, verts_z]).T
    print(f"Created {len(vertices)} vertices")

    # faces: create quads per grid cell -> two triangles
    faces = []
    def idx(i, j): return i * w + j
    for i in range(h - 1):
        for j in range(w - 1):
            v0 = idx(i, j)
            v1 = idx(i, j+1)
            v2 = idx(i+1, j)
            v3 = idx(i+1, j+1)
            faces.append([v0, v2, v1])
            faces.append([v1, v2, v3])
    faces = np.array(faces, dtype=np.int64)
    print(f"Created {len(faces)} faces")

    # colors from risk - map 0..1 to colormap
    try:
        colormap = cm.get_cmap('RdYlGn_r')  # reverse so high risk is red
    except AttributeError:
        colormap = cm.colormaps['RdYlGn_r']  # newer matplotlib version
    risk_vals = np.clip(risk.reshape(-1), 0.0, 1.0)
    colors = (colormap(risk_vals)[:, :3] * 255).astype(np.uint8)  # RGB uint8

    # if rgb provided, use it as texture: we'll bake per-vertex RGB by sampling
    if rgb is not None:
        # rgb is H,W,3 uint8
        tex = rgb.reshape(-1, 3)
        # Combine: for visualization, mix texture and risk color (alpha)
        alpha = 0.6
        final_colors = (tex.astype(float) * (1-alpha) + colors.astype(float) * alpha).astype(np.uint8)
        print("Applied RGB texture with risk overlay")
    else:
        final_colors = colors
        print("Applied risk-based coloring")

    mesh = trimesh.Trimesh(vertices=vertices, faces=faces, vertex_colors=final_colors, process=False)

    # simplify if too large
    if len(mesh.vertices) > max_vertices:
        print(f"Simplifying mesh from {len(mesh.vertices)} to {max_vertices} vertices")
        # use trimesh.simplify_quadratic_decimation if available; else do basic sampling
        try:
            mesh = mesh.simplify_quadratic_decimation(max_vertices)
            print("Mesh simplified successfully")
        except Exception as e:
            print(f"Simplification failed: {e}, using basic sampling")
            # fallback: sampling by vertex index (lossy)
            step = int(len(mesh.vertices) / max_vertices) + 1
            keep = np.arange(0, len(mesh.vertices), step)
            mesh = mesh.submesh([np.isin(mesh.faces, keep).all(axis=1)], append=True)
    
    return mesh

def save_mesh(mesh, out_glb, bounds=None):
    """Save mesh in multiple formats and create metadata"""
    # Create output directory if it doesn't exist
    out_dir = Path(out_glb).parent
    out_dir.mkdir(parents=True, exist_ok=True)
    
    # save GLB (binary glTF)
    mesh.export(out_glb)
    print(f"Saved GLB: {out_glb}")
    
    # also save PLY for other tools
    ply_path = out_glb.replace('.glb', '.ply')
    mesh.export(ply_path)
    print(f"Saved PLY: {ply_path}")
    
    # Create metadata file
    metadata = {
        "format": "glTF Binary",
        "vertices": len(mesh.vertices),
        "faces": len(mesh.faces),
        "bounds": {
            "min": mesh.bounds[0].tolist(),
            "max": mesh.bounds[1].tolist()
        },
        "geographic_bounds": bounds,
        "created_by": "Kerala Landslide Risk Prediction System",
        "description": "3D mesh of landslide risk prediction with elevation data"
    }
    
    metadata_path = out_glb.replace('.glb', '_metadata.json')
    with open(metadata_path, 'w') as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved metadata: {metadata_path}")

def make_preview_png(risk, dem, outpng='preview_risk.png'):
    """Create preview images of the risk data"""
    fig, axes = plt.subplots(1, 2, figsize=(12, 5))
    
    # Risk preview
    im1 = axes[0].imshow(risk, cmap='RdYlGn_r', vmin=0, vmax=1)
    axes[0].set_title('Landslide Risk Prediction')
    axes[0].set_xlabel('X (pixels)')
    axes[0].set_ylabel('Y (pixels)')
    plt.colorbar(im1, ax=axes[0], label='Risk Level (0-1)')
    
    # DEM preview
    im2 = axes[1].imshow(dem, cmap='terrain')
    axes[1].set_title('Digital Elevation Model')
    axes[1].set_xlabel('X (pixels)')
    axes[1].set_ylabel('Y (pixels)')
    plt.colorbar(im2, ax=axes[1], label='Elevation (m)')
    
    plt.tight_layout()
    plt.savefig(outpng, dpi=150, bbox_inches='tight')
    print(f"Preview saved: {outpng}")
    plt.close()

def create_web_viewer_html(glb_path, output_html='viewer.html'):
    """Create a Three.js web viewer for the 3D mesh"""
    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kerala Landslide Risk 3D Viewer</title>
    <style>
        body {{
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            overflow: hidden;
        }}
        #container {{
            position: relative;
            width: 100vw;
            height: 100vh;
        }}
        #info {{
            position: absolute;
            top: 10px;
            left: 10px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 15px;
            border-radius: 8px;
            font-size: 14px;
            z-index: 100;
            max-width: 300px;
        }}
        #controls {{
            position: absolute;
            bottom: 10px;
            left: 10px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 15px;
            border-radius: 8px;
            z-index: 100;
        }}
        button {{
            background: #4CAF50;
            color: white;
            border: none;
            padding: 8px 16px;
            margin: 5px;
            border-radius: 4px;
            cursor: pointer;
        }}
        button:hover {{
            background: #45a049;
        }}
        canvas {{
            display: block;
        }}
    </style>
</head>
<body>
    <div id="container">
        <div id="info">
            <h3>Kerala Landslide Risk 3D Viewer</h3>
            <p><strong>Risk Levels:</strong></p>
            <p><span style="color: #4CAF50;">Low Risk</span> (0.0 - 0.3)</p>
            <p><span style="color: #FFC107;">Medium Risk</span> (0.3 - 0.7)</p>
            <p><span style="color: #F44336;">High Risk</span> (0.7 - 1.0)</p>
            <p><strong>Controls:</strong></p>
            <p>• Mouse: Rotate view</p>
            <p>• Scroll: Zoom in/out</p>
            <p>• Right-click + drag: Pan</p>
        </div>
        
        <div id="controls">
            <button onclick="resetView()">Reset View</button>
            <button onclick="toggleWireframe()">Toggle Wireframe</button>
            <button onclick="toggleStats()">Toggle Stats</button>
        </div>
    </div>

    <script type="module">
        import * as THREE from 'https://unpkg.com/three@0.155.0/build/three.module.js';
        import {{ GLTFLoader }} from 'https://unpkg.com/three@0.155.0/examples/jsm/loaders/GLTFLoader.js';
        import {{ OrbitControls }} from 'https://unpkg.com/three@0.155.0/examples/jsm/controls/OrbitControls.js';
        import Stats from 'https://unpkg.com/three@0.155.0/examples/jsm/libs/stats.module.js';

        // Scene setup
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x87CEEB); // Sky blue
        
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100000);
        camera.position.set(0, -200, 200);
        
        const renderer = new THREE.WebGLRenderer({{ antialias: true }});
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.getElementById('container').appendChild(renderer.domElement);
        
        // Controls
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.screenSpacePanning = false;
        controls.minDistance = 50;
        controls.maxDistance = 1000;
        
        // Lighting
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        scene.add(directionalLight);
        
        // Stats
        const stats = new Stats();
        stats.dom.style.position = 'absolute';
        stats.dom.style.top = '10px';
        stats.dom.style.right = '10px';
        document.getElementById('container').appendChild(stats.dom);
        stats.dom.style.display = 'none';
        
        // Load 3D model
        const loader = new GLTFLoader();
        let model = null;
        
        loader.load('{Path(glb_path).name}', (gltf) => {{
            model = gltf.scene;
            scene.add(model);
            
            // Center and scale the model
            const bbox = new THREE.Box3().setFromObject(model);
            const center = bbox.getCenter(new THREE.Vector3());
            const size = bbox.getSize(new THREE.Vector3());
            
            // Center the model
            model.position.sub(center);
            
            // Scale to reasonable size
            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 100 / maxDim;
            model.scale.setScalar(scale);
            
            // Position camera to view the model
            camera.position.set(0, -size.y * scale * 0.8, size.z * scale * 0.8);
            controls.target.set(0, 0, 0);
            controls.update();
            
            console.log('3D model loaded successfully');
        }}, undefined, (error) => {{
            console.error('Error loading 3D model:', error);
            document.getElementById('info').innerHTML = '<h3>❌ Error Loading 3D Model</h3><p>Could not load the GLB file. Please check the file path.</p>';
        }});
        
        // Animation loop
        function animate() {{
            requestAnimationFrame(animate);
            controls.update();
            renderer.render(scene, camera);
            stats.update();
        }}
        animate();
        
        // Window resize
        window.addEventListener('resize', () => {{
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }});
        
        // Global functions for controls
        window.resetView = function() {{
            if (model) {{
                camera.position.set(0, -200, 200);
                controls.target.set(0, 0, 0);
                controls.update();
            }}
        }};
        
        window.toggleWireframe = function() {{
            if (model) {{
                model.traverse((child) => {{
                    if (child.isMesh) {{
                        child.material.wireframe = !child.material.wireframe;
                    }}
                }});
            }}
        }};
        
        window.toggleStats = function() {{
            stats.dom.style.display = stats.dom.style.display === 'none' ? 'block' : 'none';
        }};
    </script>
</body>
</html>"""
    
    with open(output_html, 'w', encoding='utf-8') as f:
        f.write(html_content)
    print(f"Web viewer created: {output_html}")

def create_ar_viewer_html(glb_path, output_html='ar_viewer.html'):
    """Create a WebAR viewer using model-viewer"""
    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kerala Landslide Risk AR Viewer</title>
    <script type="module" src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js"></script>
    <style>
        body {{
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            overflow: hidden;
        }}
        model-viewer {{
            width: 100vw;
            height: 100vh;
            background-color: transparent;
        }}
        #info {{
            position: absolute;
            top: 10px;
            left: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 15px;
            border-radius: 8px;
            font-size: 14px;
            z-index: 100;
            max-width: 300px;
        }}
        #controls {{
            position: absolute;
            bottom: 10px;
            left: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 15px;
            border-radius: 8px;
            z-index: 100;
        }}
        button {{
            background: #4CAF50;
            color: white;
            border: none;
            padding: 8px 16px;
            margin: 5px;
            border-radius: 4px;
            cursor: pointer;
        }}
        button:hover {{
            background: #45a049;
        }}
        .risk-legend {{
            display: flex;
            align-items: center;
            margin: 5px 0;
        }}
        .risk-color {{
            width: 20px;
            height: 20px;
            border-radius: 50%;
            margin-right: 10px;
        }}
    </style>
</head>
<body>
    <div id="info">
            <h3>Kerala Landslide Risk AR Viewer</h3>
        <p><strong>AR Instructions:</strong></p>
        <p>1. Allow camera access</p>
        <p>2. Point camera at a flat surface</p>
        <p>3. Tap "View in your space"</p>
        <p>4. Move device to explore the 3D model</p>
        
        <div class="risk-legend">
            <div class="risk-color" style="background-color: #4CAF50;"></div>
            <span>Low Risk (0.0 - 0.3)</span>
        </div>
        <div class="risk-legend">
            <div class="risk-color" style="background-color: #FFC107;"></div>
            <span>Medium Risk (0.3 - 0.7)</span>
        </div>
        <div class="risk-legend">
            <div class="risk-color" style="background-color: #F44336;"></div>
            <span>High Risk (0.7 - 1.0)</span>
        </div>
    </div>
    
    <div id="controls">
        <button onclick="resetModel()">Reset Model</button>
        <button onclick="toggleAnimation()">Toggle Animation</button>
    </div>

    <model-viewer 
        src="{Path(glb_path).name}"
        alt="Kerala Landslide Risk 3D Model"
        ar 
        ar-modes="webxr scene-viewer quick-look"
        camera-controls 
        auto-rotate
        shadow-intensity="1"
        exposure="1.2"
        environment-image="https://unpkg.com/three@0.155.0/examples/textures/equirectangular/venice_sunset_1k.hdr"
        skybox-image="https://unpkg.com/three@0.155.0/examples/textures/equirectangular/venice_sunset_1k.hdr">
        
        <div class="progress-bar hide" slot="progress-bar">
            <div class="update-bar"></div>
        </div>
        
        <button slot="ar-button" id="ar-button">
            View in your space
        </button>
        
        <div id="ar-prompt">
            <img src="https://modelviewer.dev/shared-assets/icons/hand.png">
        </div>
    </model-viewer>

    <script>
        const modelViewer = document.querySelector('model-viewer');
        
        // Model loaded event
        modelViewer.addEventListener('load', () => {{
            console.log('3D model loaded successfully');
            document.getElementById('info').innerHTML += '<p><strong>✅ Model loaded!</strong></p>';
        }});
        
        // AR session started
        modelViewer.addEventListener('ar-status', (event) => {{
            if (event.detail.status === 'not-presenting') {{
                console.log('AR session ended');
            }} else if (event.detail.status === 'session-started') {{
                console.log('AR session started');
            }}
        }});
        
        // Global functions
        window.resetModel = function() {{
            modelViewer.cameraOrbit = '0deg 75deg 100%';
            modelViewer.cameraTarget = '0m 0m 0m';
        }};
        
        window.toggleAnimation = function() {{
            modelViewer.autoRotate = !modelViewer.autoRotate;
        }};
        
        // Handle errors
        modelViewer.addEventListener('error', (event) => {{
            console.error('Model viewer error:', event.detail);
            document.getElementById('info').innerHTML = '<h3>❌ Error Loading Model</h3><p>Could not load the 3D model. Please check the file path and try again.</p>';
        }});
    </script>
</body>
</html>"""
    
    with open(output_html, 'w', encoding='utf-8') as f:
        f.write(html_content)
    print(f"AR viewer created: {output_html}")

def main(args):
    """Main function to process rasters and create 3D mesh"""
    print("Kerala Landslide Risk 3D Mesh Generator")
    print("=" * 50)
    
    # Check input files
    if not os.path.exists(args.risk):
        print(f"Risk file not found: {args.risk}")
        return 1
    
    if not os.path.exists(args.dem):
        print(f"DEM file not found: {args.dem}")
        return 1
    
    if args.rgb and not os.path.exists(args.rgb):
        print(f"RGB file not found: {args.rgb}, continuing without RGB texture")
        args.rgb = None
    
    # Load and align data
    risk, dem, rgb, profile, bounds = load_aligned(args.risk, args.dem, args.rgb)
    
    # Optionally downsample for speed
    if args.downsample > 1:
        print(f"Downsampling by factor {args.downsample}")
        risk = risk[::args.downsample, ::args.downsample]
        dem = dem[::args.downsample, ::args.downsample]
        if rgb is not None:
            rgb = rgb[::args.downsample, ::args.downsample]
        # adjust transform in profile (coarse method)
        profile['transform'] = rasterio.Affine(profile['transform'].a * args.downsample,
                                              profile['transform'].b,
                                              profile['transform'].c,
                                              profile['transform'].d,
                                              profile['transform'].e * args.downsample,
                                              profile['transform'].f)

    # Create preview images
    preview_path = args.preview or 'preview_risk.png'
    make_preview_png(risk, dem, preview_path)

    # Create 3D mesh
    print("Creating 3D mesh...")
    mesh = create_mesh_from_grid(dem, risk, profile, rgb=rgb, 
                               max_vertices=args.max_vertices, 
                               zscale=args.zscale, 
                               smooth=args.smooth)
    
    # Save mesh
    save_mesh(mesh, args.out, bounds)
    
    # Create web viewers
    web_viewer_path = args.out.replace('.glb', '_viewer.html')
    create_web_viewer_html(args.out, web_viewer_path)
    
    ar_viewer_path = args.out.replace('.glb', '_ar.html')
    create_ar_viewer_html(args.out, ar_viewer_path)
    
    print("\n3D mesh generation completed successfully!")
    print(f"Output files:")
    print(f"   - 3D Model: {args.out}")
    print(f"   - PLY Format: {args.out.replace('.glb', '.ply')}")
    print(f"   - Preview: {preview_path}")
    print(f"   - Web Viewer: {web_viewer_path}")
    print(f"   - AR Viewer: {ar_viewer_path}")
    print(f"   - Metadata: {args.out.replace('.glb', '_metadata.json')}")
    
    print(f"\nTo view the 3D model:")
    print(f"   1. Open {web_viewer_path} in a web browser")
    print(f"   2. For AR: Open {ar_viewer_path} on a mobile device")
    print(f"   3. Use mouse/touch to interact with the 3D model")
    
    return 0

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Convert landslide risk GeoTIFF to 3D mesh for AR/Web viewing')
    parser.add_argument('--risk', required=True, help='Risk prediction GeoTIFF file')
    parser.add_argument('--dem', required=True, help='Digital Elevation Model GeoTIFF file')
    parser.add_argument('--rgb', help='RGB imagery GeoTIFF file (optional)')
    parser.add_argument('--out', default='output.glb', help='Output GLB file path')
    parser.add_argument('--max-vertices', type=int, default=200000, help='Maximum number of vertices')
    parser.add_argument('--downsample', type=int, default=1, help='Downsample factor for speed')
    parser.add_argument('--zscale', type=float, default=1.0, help='Z-axis scaling factor')
    parser.add_argument('--smooth', type=int, default=1, help='Smoothing sigma (0=no smoothing)')
    parser.add_argument('--preview', help='Preview image output path')
    
    args = parser.parse_args()
    sys.exit(main(args))
