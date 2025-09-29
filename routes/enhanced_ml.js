// Enhanced ML API routes for real-time landslide prediction
const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Initialize enhanced ML predictor
let mlPredictor = null;

// Train models endpoint
router.post('/train', async (req, res) => {
    try {
        console.log('🤖 Training enhanced ML models...');
        
        const pythonProcess = spawn('python', ['enhanced_ml_predictor.py'], {
            cwd: process.cwd()
        });

        let output = '';
        let errorOutput = '';

        pythonProcess.stdout.on('data', (data) => {
            output += data.toString();
            console.log('Training Output:', data.toString());
        });

        pythonProcess.stderr.on('data', (data) => {
            errorOutput += data.toString();
            console.error('Training Error:', data.toString());
        });

        pythonProcess.on('close', (code) => {
            if (code === 0) {
                res.json({
                    success: true,
                    message: 'Enhanced ML models trained successfully',
                    output: output,
                    timestamp: new Date().toISOString()
                });
            } else {
                res.status(500).json({
                    success: false,
                    error: 'Model training failed',
                    details: errorOutput,
                    output: output
                });
            }
        });
        
    } catch (error) {
        console.error('Error training models:', error);
        res.status(500).json({ 
            error: 'Model training failed',
            details: error.message 
        });
    }
});

// Predict landslide risk for a single location
router.post('/predict', async (req, res) => {
    try {
        const { lat, lon, year } = req.body;
        
        if (!lat || !lon) {
            return res.status(400).json({
                error: 'Latitude and longitude are required'
            });
        }
        
        console.log(`🔮 Making landslide prediction for ${lat}, ${lon}...`);
        
        // Create a Python script to make prediction
        // Use the dedicated API script
        const scriptPath = path.join(__dirname, '..', 'api_predict.py');
        
        const pythonProcess = spawn('python', [scriptPath, lat.toString(), lon.toString(), year ? year.toString() : ''], {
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
                    const result = JSON.parse(output);
                    res.json({
                        success: true,
                        prediction: result,
                        timestamp: new Date().toISOString()
                    });
                } catch (parseError) {
                    res.status(500).json({
                        success: false,
                        error: 'Failed to parse prediction result',
                        output: output,
                        errorOutput: errorOutput
                    });
                }
            } else {
                res.status(500).json({
                    success: false,
                    error: 'Prediction failed',
                    details: errorOutput,
                    output: output
                });
            }
        });
        
    } catch (error) {
        console.error('Error making prediction:', error);
        res.status(500).json({ 
            error: 'Prediction failed',
            details: error.message 
        });
    }
});

// Batch predict for multiple locations
router.post('/batch-predict', async (req, res) => {
    try {
        const { locations } = req.body;
        
        if (!locations || !Array.isArray(locations)) {
            return res.status(400).json({
                error: 'Locations array is required'
            });
        }
        
        console.log(`🔮 Making batch predictions for ${locations.length} locations...`);
        
        // Create batch prediction script
        // Use the dedicated batch prediction script
        const scriptPath = path.join(__dirname, '..', 'api_batch_predict.py');
        
        const pythonProcess = spawn('python', [scriptPath, JSON.stringify(locations)], {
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
                    const results = JSON.parse(output);
                    res.json({
                        success: true,
                        predictions: results,
                        count: results.length,
                        timestamp: new Date().toISOString()
                    });
                } catch (parseError) {
                    res.status(500).json({
                        success: false,
                        error: 'Failed to parse batch prediction results',
                        output: output,
                        errorOutput: errorOutput
                    });
                }
            } else {
                res.status(500).json({
                    success: false,
                    error: 'Batch prediction failed',
                    details: errorOutput,
                    output: output
                });
            }
        });
        
    } catch (error) {
        console.error('Error making batch predictions:', error);
        res.status(500).json({ 
            error: 'Batch prediction failed',
            details: error.message 
        });
    }
});

// Get feature importance
router.get('/feature-importance', async (req, res) => {
    try {
        console.log('📊 Getting feature importance...');
        
        const importanceScript = `
import sys
import json
from enhanced_ml_predictor import EnhancedLandslidePredictor

# Initialize predictor
predictor = EnhancedLandslidePredictor()

# Load training data and train models
if predictor.load_training_data():
    predictor.train_models()
    
    # Get feature importance
    importance = predictor.get_feature_importance()
    
    print(json.dumps(importance, indent=2))
else:
    print(json.dumps({"error": "Failed to load training data"}))
`;
        
        // Write script to temporary file
        const scriptPath = path.join(__dirname, '..', 'temp_importance.py');
        fs.writeFileSync(scriptPath, importanceScript);
        
        const pythonProcess = spawn('python', [scriptPath], {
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
            // Clean up temporary file
            try {
                fs.unlinkSync(scriptPath);
            } catch (e) {
                console.log('Could not delete temp file:', e.message);
            }
            
            if (code === 0) {
                try {
                    const importance = JSON.parse(output);
                    res.json({
                        success: true,
                        feature_importance: importance,
                        timestamp: new Date().toISOString()
                    });
                } catch (parseError) {
                    res.status(500).json({
                        success: false,
                        error: 'Failed to parse feature importance',
                        output: output,
                        errorOutput: errorOutput
                    });
                }
            } else {
                res.status(500).json({
                    success: false,
                    error: 'Failed to get feature importance',
                    details: errorOutput,
                    output: output
                });
            }
        });
        
    } catch (error) {
        console.error('Error getting feature importance:', error);
        res.status(500).json({ 
            error: 'Failed to get feature importance',
            details: error.message 
        });
    }
});

// Health check
router.get('/health', async (req, res) => {
    try {
        const status = {
            service: 'Enhanced ML Prediction API',
            status: 'operational',
            success: true,
            timestamp: new Date().toISOString(),
            features: [
                'Real-time satellite data fetching',
                'Rainfall forecast integration',
                'Multi-model ensemble prediction',
                'Batch prediction support',
                'Feature importance analysis'
            ],
            models: [
                'Random Forest',
                'Gradient Boosting',
                'SVM',
                'Logistic Regression'
            ]
        };
        
        res.json(status);
    } catch (error) {
        console.error('Error checking health:', error);
        res.status(500).json({ error: 'Health check failed' });
    }
});

module.exports = router;
