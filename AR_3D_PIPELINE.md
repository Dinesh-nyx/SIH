# 🎯 Complete AR/3D Pipeline for Landslide Risk Visualization

This document provides a complete, automated pipeline to convert your landslide risk prediction GeoTIFFs into interactive 3D meshes and AR experiences.

## 🚀 **Fully Automated Pipeline**

### **Step 1: Install Dependencies**
```bash
# Install Python packages for 3D mesh generation
pip install trimesh pygltflib pyglet scipy Pillow

# Install existing project dependencies
pip install -r requirements.txt
npm install
```

### **Step 2: Create Sample Data (Optional)**
```bash
# Generate sample DEM, RGB, and risk data for testing
npm run create-sample-data
# or
python scripts/create_sample_data.py --output-dir data/sample --resolution 300
```

### **Step 3: Run Complete Pipeline**
```bash
# This automatically:
# 1. Fetches weather forecasts
# 2. Creates GeoTIFF files
# 3. Generates 3D meshes
# 4. Creates web and AR viewers
npm run generate-3d-meshes
# or
python scripts/create_geotiff.py
```

### **Step 4: View Results**
- **Web Viewer**: Open `data/3d/*_viewer.html` in browser
- **AR Viewer**: Open `data/3d/*_ar.html` on mobile device
- **3D Models**: `data/3d/*.glb` files for any 3D software

## 📁 **File Structure**

```
sih/
├── scripts/
│   ├── raster_to_3d.py          # Main 3D mesh generator
│   ├── create_sample_data.py     # Sample data generator
│   └── create_geotiff.py        # Updated with 3D generation
├── data/
│   ├── forecasts/               # Risk prediction GeoTIFFs
│   ├── dem/                     # Digital Elevation Models
│   ├── rgb/                     # RGB satellite imagery
│   ├── storage/                 # Local storage (FREE)
│   └── 3d/                      # Generated 3D meshes and viewers
│       ├── *.glb                # 3D models (glTF Binary)
│       ├── *.ply                # 3D models (PLY format)
│       ├── *_viewer.html        # Three.js web viewer
│       ├── *_ar.html            # WebAR viewer
│       └── *_metadata.json      # Model metadata
└── requirements.txt             # Updated with 3D packages
```

## 🎮 **Usage Examples**

### **Basic 3D Generation**
```bash
python scripts/raster_to_3d.py \
    --risk data/forecasts/risk.tif \
    --dem data/dem/dem.tif \
    --out data/3d/risk_3d.glb
```

### **Advanced 3D Generation with RGB**
```bash
python scripts/raster_to_3d.py \
    --risk data/forecasts/munnar_risk.tif \
    --dem data/dem/munnar_dem.tif \
    --rgb data/rgb/munnar_rgb.tif \
    --out data/3d/munnar_3d.glb \
    --max-vertices 120000 \
    --downsample 2 \
    --zscale 1.5 \
    --smooth 1
```

### **Batch Processing**
```bash
# Process all risk files
for risk_file in data/forecasts/*.tif; do
    python scripts/raster_to_3d.py \
        --risk "$risk_file" \
        --dem data/dem/dem.tif \
        --out "data/3d/$(basename "$risk_file" .tif)_3d.glb"
done
```

## 🌐 **Web Viewing**

### **Three.js Viewer Features**
- **Interactive Navigation**: Mouse/touch controls
- **Risk Visualization**: Color-coded risk levels
- **Lighting & Shadows**: Realistic rendering
- **Performance Stats**: FPS and vertex count
- **Wireframe Toggle**: Technical view
- **Reset View**: Return to default position

### **Controls**
- **Mouse**: Rotate view
- **Scroll**: Zoom in/out
- **Right-click + drag**: Pan
- **Buttons**: Reset, wireframe, stats

## 📱 **AR Integration**

### **WebAR Features**
- **Surface Detection**: Place on flat surfaces
- **Camera Tracking**: Real-time tracking
- **Touch Interactions**: Scale and rotate
- **Risk Legend**: Color-coded overlay
- **Cross-platform**: Works on iOS/Android

### **AR Instructions**
1. Open `*_ar.html` on mobile device
2. Allow camera access
3. Point camera at flat surface
4. Tap "View in your space"
5. Move device to explore 3D model

## 🎨 **Customization Options**

### **Risk Color Mapping**
- **Green** (0.0-0.3): Low risk
- **Yellow** (0.3-0.7): Medium risk
- **Red** (0.7-1.0): High risk
- **Customizable**: Modify colormap in script

### **Mesh Parameters**
| Parameter | Description | Default | Range |
|-----------|-------------|---------|-------|
| `--max-vertices` | Mesh complexity | 200000 | 10000-500000 |
| `--downsample` | Speed vs quality | 1 | 1-8 |
| `--zscale` | Height exaggeration | 1.0 | 0.1-5.0 |
| `--smooth` | Noise reduction | 1 | 0-5 |

### **Texture Blending**
- **RGB + Risk**: 60% risk color, 40% RGB texture
- **Risk Only**: Pure risk-based coloring
- **RGB Only**: Satellite imagery only

## 🔧 **Technical Details**

### **Coordinate Systems**
- **Input**: Geographic coordinates (WGS84)
- **Processing**: Same coordinate system preserved
- **Output**: Geographic coordinates in GLB
- **AR**: Automatic conversion to local coordinates

### **Mesh Generation Process**
1. **Resample**: Align all rasters to same grid
2. **Smooth**: Apply Gaussian filtering
3. **Grid**: Create regular mesh from pixels
4. **Triangulate**: Convert quads to triangles
5. **Color**: Apply risk-based vertex colors
6. **Simplify**: Reduce vertices if needed
7. **Export**: Save in multiple formats

### **Performance Optimization**
- **Downsampling**: Reduces processing time
- **Vertex Limiting**: Controls file size
- **Smoothing**: Balances detail vs noise
- **Compression**: LZW compression for GeoTIFFs

## 📊 **Output Formats**

### **3D Models**
- **GLB**: Binary glTF (recommended for web/AR)
- **PLY**: ASCII format (compatible with most software)
- **Metadata**: JSON with model statistics

### **Visualization**
- **Preview PNG**: 2D risk and elevation preview
- **Web Viewer**: Interactive Three.js viewer
- **AR Viewer**: WebAR using model-viewer

## 🚨 **Troubleshooting**

### **Common Issues**

#### **Memory Errors**
```bash
# Reduce mesh complexity
--max-vertices 50000 --downsample 4
```

#### **Slow Processing**
```bash
# Increase downsampling
--downsample 4 --smooth 0
```

#### **Poor Quality**
```bash
# Reduce downsampling, increase smoothing
--downsample 1 --smooth 2
```

#### **AR Not Working**
- Check HTTPS requirement
- Verify device compatibility
- Test with simple models first

### **File Size Optimization**
- **GLB**: Compressed binary format
- **Downsampling**: Reduces file size significantly
- **Simplification**: Balances quality vs size

## 🔮 **Advanced Features**

### **Animation Support**
```python
# Generate multiple time steps
for day in range(7):
    risk_file = f"risk_day_{day}.tif"
    output_file = f"risk_day_{day}.glb"
    # Process each day
```

### **Multi-Resolution LOD**
```bash
# High detail
python raster_to_3d.py --risk risk.tif --dem dem.tif --out risk_hd.glb --downsample 1 --max-vertices 200000

# Medium detail  
python raster_to_3d.py --risk risk.tif --dem dem.tif --out risk_md.glb --downsample 2 --max-vertices 100000

# Low detail
python raster_to_3d.py --risk risk.tif --dem dem.tif --out risk_ld.glb --downsample 4 --max-vertices 50000
```

### **API Integration**
```javascript
// Serve 3D models via API
app.get('/api/3d/:modelId', (req, res) => {
    const modelPath = `data/3d/${req.params.modelId}.glb`;
    res.sendFile(path.resolve(modelPath));
});
```

## 📈 **Use Cases**

### **1. Risk Communication**
- **Stakeholders**: Visualize risk in 3D context
- **Public**: Interactive risk maps
- **Emergency**: AR overlays for field teams

### **2. Planning and Analysis**
- **Urban Planning**: 3D risk assessment
- **Infrastructure**: Route planning with risk data
- **Monitoring**: Temporal risk visualization

### **3. Education and Training**
- **Students**: Interactive learning tools
- **Professionals**: Training simulations
- **Public**: Awareness campaigns

## 🎯 **Integration with Main System**

### **Automatic Generation**
The 3D mesh generation is automatically triggered when running:
```bash
python scripts/create_geotiff.py
```

### **Database Storage**
Store 3D model metadata:
```sql
CREATE TABLE model_3d (
    id SERIAL PRIMARY KEY,
    risk_prediction_id INTEGER REFERENCES risk_predictions(id),
    glb_path VARCHAR(500),
    ply_path VARCHAR(500),
    vertex_count INTEGER,
    face_count INTEGER,
    file_size BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🚀 **Quick Commands Reference**

```bash
# Install dependencies
pip install trimesh pygltflib pyglet scipy Pillow

# Create sample data
npm run create-sample-data

# Generate 3D meshes
npm run generate-3d-meshes

# Manual 3D generation
python scripts/raster_to_3d.py --risk risk.tif --dem dem.tif --out output.glb

# View results
open data/3d/*_viewer.html    # Web viewer
open data/3d/*_ar.html       # AR viewer (mobile)
```

---

**🎉 Your landslide risk predictions are now ready for immersive 3D and AR viewing!**

The automated pipeline converts your 2D risk maps into interactive 3D experiences that can be viewed on any device, from web browsers to AR-enabled mobile devices. All storage is **100% FREE** using local storage and optional GitHub Releases.
