// Machine Learning API routes for Earth Engine integration
const express = require('express');
const EarthEngineMLIntegration = require('../scripts/earth_engine_integration');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Initialize Earth Engine ML integration
const eeML = new EarthEngineMLIntegration();

// Initialize on startup
eeML.initialize().then(authenticated => {
    if (authenticated) {
        console.log('✅ Earth Engine ML integration ready');
    } else {
        console.log('⚠️  Earth Engine ML integration requires authentication setup');
    }
});

// Get terrain data for 3D visualization
router.get('/terrain-data/:zone', async (req, res) => {
    try {
        const { zone } = req.params;
        console.log(`🛰️  Extracting satellite features for ${zone}...`);
        
        // Load existing 3D data
        const terrainMeshPath = path.join(__dirname, '../data/3d/terrain_mesh.json');
        const terrainScenariosPath = path.join(__dirname, '../data/3d/terrain_scenarios.json');
        
        if (!fs.existsSync(terrainMeshPath) || !fs.existsSync(terrainScenariosPath)) {
            return res.status(404).json({ 
                error: '3D terrain data not found',
                message: 'Please run the terrain generation script first'
            });
        }
        
        const terrainMesh = JSON.parse(fs.readFileSync(terrainMeshPath, 'utf8'));
        const terrainScenarios = JSON.parse(fs.readFileSync(terrainScenariosPath, 'utf8'));
        
        res.json({
            zone: zone,
            terrain_mesh: terrainMesh,
            scenarios: terrainScenarios,
            before: terrainScenarios.before,
            after: terrainScenarios.after,
            metadata: {
                generated_at: new Date().toISOString(),
                zone: zone,
                vertices: terrainMesh.vertices ? terrainMesh.vertices.length / 3 : 0,
                faces: terrainMesh.faces ? terrainMesh.faces.length / 3 : 0
            }
        });
    } catch (error) {
        console.error('Error loading terrain data:', error);
        res.status(500).json({ error: 'Failed to load terrain data' });
    }
});

// Health check for ML service
router.get('/health', async (req, res) => {
    try {
        const status = {
            service: 'Machine Learning API',
            earthEngine: eeML.isAuthenticated,
            timestamp: new Date().toISOString(),
            features: [
                'Satellite data processing',
                'Feature extraction (NDVI, NDWI, BSI)',
                'Random Forest classification',
                'Risk prediction',
                'GeoTIFF generation'
            ]
        };
        
        res.json(status);
    } catch (error) {
        console.error('Error checking ML health:', error);
        res.status(500).json({ error: 'ML service health check failed' });
    }
});

// Run ML analysis for a specific year
router.post('/analyze', async (req, res) => {
    try {
        const { year, useForecast, zoneId } = req.body;
        
        console.log(`🤖 Starting ML analysis for year ${year || new Date().getFullYear()}`);
        
        const result = await eeML.runMLAnalysis(
            year || new Date().getFullYear(),
            useForecast !== false
        );
        
        res.json({
            success: true,
            message: 'ML analysis completed',
            result: result,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error running ML analysis:', error);
        res.status(500).json({ 
            error: 'ML analysis failed',
            details: error.message 
        });
    }
});

// Generate risk map for a specific zone
router.post('/risk-map/:zoneId', async (req, res) => {
    try {
        const { zoneId } = req.params;
        const { year } = req.body;
        
        console.log(`🗺️  Generating risk map for zone ${zoneId}`);
        
        const riskMap = await eeML.generateRiskMap(zoneId, year);
        
        res.json({
            success: true,
            message: 'Risk map generated',
            riskMap: riskMap,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error generating risk map:', error);
        res.status(500).json({ 
            error: 'Risk map generation failed',
            details: error.message 
        });
    }
});

// Extract satellite features for a location
router.get('/features/:lat/:lon', async (req, res) => {
    try {
        const { lat, lon } = req.params;
        const { year } = req.query;
        
        console.log(`🛰️  Extracting satellite features for ${lat}, ${lon}`);
        
        const features = await eeML.getSatelliteFeatures(
            parseFloat(lat), 
            parseFloat(lon), 
            year || new Date().getFullYear()
        );
        
        res.json({
            success: true,
            features: features,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error extracting satellite features:', error);
        res.status(500).json({ 
            error: 'Feature extraction failed',
            details: error.message 
        });
    }
});

// Train ML model
router.post('/train', async (req, res) => {
    try {
        const { trainingData, algorithm = 'RandomForest' } = req.body;
        
        console.log('🎓 Training ML model...');
        
        const trainingResult = await eeML.trainModel(trainingData);
        
        res.json({
            success: true,
            message: 'Model training completed',
            trainingResult: trainingResult,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error training model:', error);
        res.status(500).json({ 
            error: 'Model training failed',
            details: error.message 
        });
    }
});

// Make risk prediction
router.post('/predict', async (req, res) => {
    try {
        const { features, modelId } = req.body;
        
        console.log('🔮 Making risk prediction...');
        
        const prediction = await eeML.predictRisk(features, modelId);
        
        res.json({
            success: true,
            prediction: prediction,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error making prediction:', error);
        res.status(500).json({ 
            error: 'Prediction failed',
            details: error.message 
        });
    }
});

// Get available risk maps
router.get('/risk-maps', async (req, res) => {
    try {
        const riskMapsDir = path.join(__dirname, '..', 'data', 'risk_maps');
        
        if (!fs.existsSync(riskMapsDir)) {
            return res.json({ riskMaps: [] });
        }
        
        const files = fs.readdirSync(riskMapsDir);
        const riskMaps = files
            .filter(file => file.endsWith('.json'))
            .map(file => {
                const filePath = path.join(riskMapsDir, file);
                const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
                return {
                    ...data,
                    filename: file,
                    path: `/data/risk_maps/${file}`
                };
            })
            .sort((a, b) => new Date(b.generated) - new Date(a.generated));
        
        res.json({
            success: true,
            riskMaps: riskMaps,
            total: riskMaps.length
        });
        
    } catch (error) {
        console.error('Error listing risk maps:', error);
        res.status(500).json({ error: 'Failed to list risk maps' });
    }
});

// Download risk map GeoTIFF
router.get('/risk-maps/:filename', async (req, res) => {
    try {
        const { filename } = req.params;
        const filePath = path.join(__dirname, '..', 'data', 'risk_maps', filename);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'Risk map not found' });
        }
        
        res.download(filePath);
        
    } catch (error) {
        console.error('Error downloading risk map:', error);
        res.status(500).json({ error: 'Failed to download risk map' });
    }
});

// Setup Earth Engine authentication
router.post('/setup-auth', async (req, res) => {
    try {
        const { credentials, projectId } = req.body;
        
        if (!credentials || !projectId) {
            return res.status(400).json({ 
                error: 'Credentials and project ID are required' 
            });
        }
        
        // Save credentials
        const credentialsPath = path.join(__dirname, '..', 'ee-credentials.json');
        fs.writeFileSync(credentialsPath, JSON.stringify(credentials, null, 2));
        
        // Update environment
        process.env.EE_PROJECT_ID = projectId;
        process.env.GOOGLE_APPLICATION_CREDENTIALS = credentialsPath;
        
        // Reinitialize
        await eeML.initialize();
        
        res.json({
            success: true,
            message: 'Earth Engine authentication configured',
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error setting up authentication:', error);
        res.status(500).json({ 
            error: 'Authentication setup failed',
            details: error.message 
        });
    }
});

// Run complete workflow
router.post('/complete-workflow', async (req, res) => {
  try {
    console.log('🚀 Starting complete landslide risk prediction workflow...');
    
    // Run the complete workflow Python script
    const { spawn } = require('child_process');
    const path = require('path');
    
    const scriptPath = path.join(__dirname, '..', 'scripts', 'complete_workflow.py');
    
    const child = spawn('python', [scriptPath], {
      cwd: path.join(__dirname, '..')
    });

    let output = '';
    let errorOutput = '';

    child.stdout.on('data', (data) => {
      output += data.toString();
      console.log('Workflow Output:', data.toString());
    });

    child.stderr.on('data', (data) => {
      errorOutput += data.toString();
      console.error('Workflow Error:', data.toString());
    });

    child.on('close', (code) => {
      if (code === 0) {
        // Try to parse the results file
        try {
          const fs = require('fs');
          const resultsPath = path.join(__dirname, '..', 'data', 'complete_workflow_results.json');
          
          if (fs.existsSync(resultsPath)) {
            const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
            res.json({
              success: true,
              message: 'Complete workflow executed successfully',
              results: results,
              timestamp: new Date().toISOString()
            });
          } else {
            res.json({
              success: true,
              message: 'Complete workflow executed successfully',
              output: output,
              timestamp: new Date().toISOString()
            });
          }
        } catch (parseError) {
          res.json({
            success: true,
            message: 'Complete workflow executed successfully',
            output: output,
            timestamp: new Date().toISOString()
          });
        }
      } else {
        res.status(500).json({ 
          error: 'Complete workflow failed',
          details: errorOutput,
          output: output
        });
      }
    });
    
  } catch (error) {
    console.error('Error running complete workflow:', error);
    res.status(500).json({ 
      error: 'Failed to run complete workflow',
      details: error.message 
    });
  }
});

// Terrain data endpoint for 3D viewer
router.get('/terrain-data/:zone', async (req, res) => {
    try {
        const zone = req.params.zone;
        console.log(`Fetching terrain data for zone: ${zone}`);
        
        // Zone coordinates mapping
        const zoneData = {
            'kozhikode_zone_1': { lat: 11.2588, lon: 75.7804, risk_level: 'medium' },
            'thiruvananthapuram_zone_3': { lat: 8.5241, lon: 76.9366, risk_level: 'low' },
            'thiruvananthapuram_zone_6': { lat: 8.5241, lon: 76.9366, risk_level: 'low' },
            'kozhikode_zone_9': { lat: 11.2588, lon: 75.7804, risk_level: 'medium' },
            'kozhikode_zone_12': { lat: 11.2588, lon: 75.7804, risk_level: 'high' }
        };
        
        const zoneInfo = zoneData[zone];
        if (!zoneInfo) {
            return res.status(404).json({
                success: false,
                message: 'Zone not found'
            });
        }
        
        // Generate terrain data using the ML fallback system
        const { spawn } = require('child_process');
        const pythonProcess = spawn('python', ['scripts/ml_fallback.py', '--features-only', '--lat', zoneInfo.lat.toString(), '--lon', zoneInfo.lon.toString(), '--year', '2024'], {
            cwd: process.cwd()
        });
        
        let output = '';
        let errorOutput = '';
        
        pythonProcess.stdout.on('data', (data) => {
            output += data.toString();
        });
        
        pythonProcess.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });
        
        pythonProcess.on('close', (code) => {
            if (code === 0) {
                try {
                    // Parse the JSON output from the Python script
                    const lines = output.split('\n');
                    let jsonOutput = '';
                    let inJson = false;
                    
                    for (const line of lines) {
                        if (line.trim().startsWith('{')) {
                            inJson = true;
                        }
                        if (inJson) {
                            jsonOutput += line + '\n';
                        }
                        if (line.trim().endsWith('}')) {
                            break;
                        }
                    }
                    
                    const satelliteFeatures = JSON.parse(jsonOutput.trim());
                    
                    // Generate before and after terrain data
                    const terrainData = {
                        zone: zone,
                        location: { lat: zoneInfo.lat, lon: zoneInfo.lon },
                        risk_level: zoneInfo.risk_level,
                        before: {
                            elevation: satelliteFeatures.elevation || 10,
                            slope: satelliteFeatures.slope || 1,
                            ndvi: satelliteFeatures.ndvi || 0.5,
                            ndwi: satelliteFeatures.ndwi || 0.3,
                            bsi: satelliteFeatures.bsi || 0.4,
                            aspect: satelliteFeatures.aspect || 180,
                            land_cover: satelliteFeatures.land_cover || 'agriculture',
                            soil_type: satelliteFeatures.soil_type || 'loamy'
                        },
                        after: {
                            elevation: Math.max(0, (satelliteFeatures.elevation || 10) - 5), // Reduced elevation after landslide
                            slope: Math.max(0, (satelliteFeatures.slope || 1) - 0.5), // Reduced slope
                            ndvi: Math.max(0, (satelliteFeatures.ndvi || 0.5) - 0.2), // Reduced vegetation
                            ndwi: (satelliteFeatures.ndwi || 0.3) + 0.1, // Increased water content
                            bsi: Math.min(1, (satelliteFeatures.bsi || 0.4) + 0.2), // Increased bare soil
                            aspect: satelliteFeatures.aspect || 180,
                            land_cover: 'disturbed',
                            soil_type: 'eroded'
                        }
                    };
                    
                    res.json(terrainData);
                    
                } catch (parseError) {
                    console.error('Error parsing terrain data:', parseError);
                    res.status(500).json({
                        success: false,
                        message: 'Error parsing terrain data',
                        error: parseError.message
                    });
                }
            } else {
                console.error(`Terrain data fetch failed with code ${code}`);
                res.status(500).json({
                    success: false,
                    message: 'Failed to fetch terrain data',
                    error: errorOutput
                });
            }
        });
        
    } catch (error) {
        console.error('Error fetching terrain data:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching terrain data',
            error: error.message
        });
    }
});

module.exports = router;
