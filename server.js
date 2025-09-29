// Express server for Kerala Landslide Risk Prediction System
// Usage: npm start or node server.js

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Serve 3D files
app.use('/data/3d', express.static('data/3d'));

// Serve risk maps
app.use('/data/risk_maps', express.static('data/risk_maps'));

// Import route modules
const forecastRoutes = require('./routes/forecast');
const zonesRoutes = require('./routes/zones');
const riskRoutes = require('./routes/risk');
const dataRoutes = require('./routes/data');
const modelsRoutes = require('./routes/models');
const mlRoutes = require('./routes/ml');
const enhancedMLRoutes = require('./routes/enhanced_ml');

// Routes
app.use('/api/forecast', forecastRoutes);
app.use('/api/zones', zonesRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/models', modelsRoutes);
app.use('/api/ml', mlRoutes);
app.use('/api/enhanced-ml', enhancedMLRoutes);

// Serve the main web application
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve 3D viewer

// Serve CesiumJS 3D viewer
app.get('/cesium-3d-viewer', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'cesium-3d-viewer.html'));
});

// Serve test CesiumJS page
app.get('/test-cesium', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'test-cesium.html'));
});

// Serve simple CesiumJS page
app.get('/simple-cesium', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'simple-cesium.html'));
});

// Serve location viewer page
app.get('/location-viewer', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'location-viewer.html'));
});

// Serve enhanced ML viewer page
app.get('/enhanced-ml', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'enhanced-ml-viewer.html'));
});

app.get('/enhanced-ml-3d', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'enhanced-ml-cesium-viewer.html'));
});

app.get('/fix-ar-export', (req, res) => {
    res.sendFile(path.join(__dirname, 'fix_ar_export.html'));
});

app.get('/ar-viewer', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'ar-viewer.html'));
});

app.get('/terrain-mesh-loader', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'terrain-mesh-loader.html'));
});


// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Kerala Landslide Risk Prediction Server running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
  console.log(`🔗 API: http://localhost:${PORT}/api`);
});

module.exports = app;
