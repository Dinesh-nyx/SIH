// GLB Integration Library for 3D Topography Mesh Models
// Supports Three.js to GLB conversion for CesiumJS integration

class GLBTopographyGenerator {
    constructor() {
        this.scene = new THREE.Scene();
        this.meshes = [];
    }

    // Create 3D topography mesh model (like the reference image)
    createTopographyMesh(lat, lon, type, gridSize = 50) {
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const indices = [];
        const uvs = [];
        
        const spacing = 0.0005; // ~50m spacing for detailed mesh
        
        // Generate terrain grid
        for (let i = 0; i <= gridSize; i++) {
            for (let j = 0; j <= gridSize; j++) {
                const pointLat = lat + (i - gridSize/2) * spacing;
                const pointLon = lon + (j - gridSize/2) * spacing;
                
                // Create realistic elevation based on terrain type
                let elevation;
                if (type === 'stable') {
                    // Stable terrain - smooth hills with natural variation
                    elevation = 200 + 
                        Math.sin(pointLat * 10) * 60 + 
                        Math.cos(pointLon * 10) * 40 + 
                        Math.sin(pointLat * 20) * 20 + 
                        Math.cos(pointLon * 20) * 15 + 
                        Math.random() * 25;
                } else {
                    // Damaged terrain - irregular, eroded
                    elevation = 120 + 
                        Math.sin(pointLat * 15) * 40 + 
                        Math.cos(pointLon * 15) * 30 + 
                        Math.sin(pointLat * 30) * 15 + 
                        Math.cos(pointLon * 30) * 10 + 
                        Math.random() * 50 - 25;
                }
                
                positions.push(pointLon, pointLat, elevation);
                
                // Color based on elevation and type (like reference image)
                const normalizedElevation = (elevation - 100) / 200;
                if (type === 'stable') {
                    // Green gradient for stable terrain
                    const greenIntensity = 0.2 + normalizedElevation * 0.6;
                    colors.push(0.1, greenIntensity, 0.1, 0.8);
                } else {
                    // Red/brown gradient for damaged terrain
                    const redIntensity = 0.8 - normalizedElevation * 0.3;
                    const greenIntensity = 0.3 + normalizedElevation * 0.2;
                    colors.push(redIntensity, greenIntensity, 0.1, 0.8);
                }
                
                // UV coordinates for texture mapping
                uvs.push(i / gridSize, j / gridSize);
            }
        }
        
        // Generate triangle indices
        for (let i = 0; i < gridSize; i++) {
            for (let j = 0; j < gridSize; j++) {
                const topLeft = i * (gridSize + 1) + j;
                const topRight = topLeft + 1;
                const bottomLeft = (i + 1) * (gridSize + 1) + j;
                const bottomRight = bottomLeft + 1;
                
                // First triangle
                indices.push(topLeft, bottomLeft, topRight);
                // Second triangle
                indices.push(topRight, bottomLeft, bottomRight);
            }
        }
        
        // Set up geometry
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        
        // Create material with wireframe option
        const material = new THREE.MeshLambertMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            wireframe: false,
            side: THREE.DoubleSide
        });
        
        // Create wireframe material
        const wireframeMaterial = new THREE.MeshBasicMaterial({
            vertexColors: true,
            wireframe: true,
            transparent: true,
            opacity: 0.6,
            color: 0x000000
        });
        
        // Create mesh
        const mesh = new THREE.Mesh(geometry, material);
        const wireframe = new THREE.Mesh(geometry, wireframeMaterial);
        
        return {
            mesh: mesh,
            wireframe: wireframe,
            geometry: geometry,
            material: material,
            wireframeMaterial: wireframeMaterial,
            type: type,
            position: { lat: lat, lon: lon }
        };
    }
    
    // Create 2D contour map overlay (like reference image)
    create2DContourMap(lat, lon, type) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        
        // Create contour lines
        const gridSize = 32;
        const spacing = 0.001;
        const contourData = [];
        
        for (let i = 0; i <= gridSize; i++) {
            for (let j = 0; j <= gridSize; j++) {
                const pointLat = lat + (i - gridSize/2) * spacing;
                const pointLon = lon + (j - gridSize/2) * spacing;
                
                let elevation;
                if (type === 'stable') {
                    elevation = 200 + Math.sin(pointLat * 10) * 50 + Math.cos(pointLon * 10) * 30;
                } else {
                    elevation = 120 + Math.sin(pointLat * 15) * 30 + Math.cos(pointLon * 15) * 20;
                }
                
                contourData.push({
                    x: (i / gridSize) * canvas.width,
                    y: (j / gridSize) * canvas.height,
                    elevation: elevation
                });
            }
        }
        
        // Draw contour lines
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        
        const contourLevels = [100, 120, 140, 160, 180, 200, 220, 240, 260];
        
        for (let level of contourLevels) {
            ctx.beginPath();
            let firstPoint = true;
            
            for (let i = 0; i < gridSize; i++) {
                for (let j = 0; j < gridSize; j++) {
                    const idx = i * (gridSize + 1) + j;
                    const data = contourData[idx];
                    
                    if (Math.abs(data.elevation - level) < 5) {
                        if (firstPoint) {
                            ctx.moveTo(data.x, data.y);
                            firstPoint = false;
                        } else {
                            ctx.lineTo(data.x, data.y);
                        }
                    }
                }
            }
            ctx.stroke();
        }
        
        // Add elevation labels
        ctx.fillStyle = '#000000';
        ctx.font = '12px Arial';
        contourLevels.forEach((level, index) => {
            const y = 50 + index * 50;
            ctx.fillText(level + 'm', 20, y);
        });
        
        return canvas;
    }
    
    // Convert Three.js mesh to GLB format
    async convertToGLB(mesh, filename) {
        try {
            // Check if Three.js is available
            if (typeof THREE === 'undefined') {
                throw new Error('Three.js not loaded');
            }
            
            // Try to load GLTFExporter
            let GLTFExporter;
            try {
                const module = await import('https://unpkg.com/three@0.158.0/examples/jsm/exporters/GLTFExporter.js');
                GLTFExporter = module.GLTFExporter;
            } catch (importError) {
                console.warn('GLTFExporter import failed, using fallback method');
                return this.convertToGLBFallback(mesh, filename);
            }
            
            const exporter = new GLTFExporter();
            
            // Prepare scene for export
            const exportScene = new THREE.Scene();
            exportScene.add(mesh);
            
            // Export to GLB
            const glbData = await new Promise((resolve, reject) => {
                exporter.parse(exportScene, (result) => {
                    if (result) {
                        resolve(result);
                    } else {
                        reject(new Error('GLB export failed'));
                    }
                }, { binary: true });
            });
            
            // Create download link
            const blob = new Blob([glbData], { type: 'application/octet-stream' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.click();
            
            URL.revokeObjectURL(url);
            
            return glbData;
        } catch (error) {
            console.error('GLB conversion failed:', error);
            // Try fallback method
            return this.convertToGLBFallback(mesh, filename);
        }
    }
    
    // Fallback GLB conversion method
    convertToGLBFallback(mesh, filename) {
        try {
            // Create simple mesh data
            const meshData = {
                type: '3D_Mesh',
                filename: filename,
                timestamp: new Date().toISOString(),
                geometry: {
                    positions: mesh.geometry.attributes.position.array,
                    colors: mesh.geometry.attributes.color ? mesh.geometry.attributes.color.array : null,
                    indices: mesh.geometry.index ? mesh.geometry.index.array : null
                },
                material: {
                    type: mesh.material.type,
                    color: mesh.material.color ? mesh.material.color.getHex() : 0x00ff00,
                    transparent: mesh.material.transparent,
                    opacity: mesh.material.opacity
                }
            };
            
            // Export as JSON
            const jsonData = JSON.stringify(meshData, null, 2);
            const blob = new Blob([jsonData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename.replace('.glb', '.json');
            link.click();
            
            URL.revokeObjectURL(url);
            
            return jsonData;
        } catch (error) {
            console.error('Fallback GLB conversion failed:', error);
            throw error;
        }
    }
    
    // Create composite visualization (3D mesh + 2D contour)
    createCompositeVisualization(lat, lon, type) {
        const mesh = this.createTopographyMesh(lat, lon, type);
        const contourMap = this.create2DContourMap(lat, lon, type);
        
        return {
            mesh: mesh,
            contourMap: contourMap,
            type: type,
            position: { lat: lat, lon: lon }
        };
    }
}

// Export for use in AR viewer
window.GLBTopographyGenerator = GLBTopographyGenerator;