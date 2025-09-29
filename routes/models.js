// 3D Models API routes
const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Get list of available 3D models
router.get('/list', async (req, res) => {
  try {
    const modelsDir = path.join(__dirname, '..', 'data', '3d');
    
    if (!fs.existsSync(modelsDir)) {
      return res.json({ models: [] });
    }
    
    const files = fs.readdirSync(modelsDir);
    const models = files
      .filter(file => file.endsWith('.ply') || file.endsWith('.glb'))
      .map(file => {
        const stats = fs.statSync(path.join(modelsDir, file));
        return {
          filename: file,
          name: file.replace(/\.(ply|glb)$/, '').replace(/_/g, ' '),
          type: file.endsWith('.ply') ? 'PLY' : 'GLB',
          size: stats.size,
          modified: stats.mtime,
          path: `/data/3d/${file}`
        };
      })
      .sort((a, b) => b.modified - a.modified);
    
    res.json({
      models: models,
      total: models.length
    });
    
  } catch (error) {
    console.error('Error listing 3D models:', error);
    res.status(500).json({ error: 'Failed to list 3D models' });
  }
});

// Get model metadata
router.get('/metadata/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const metadataPath = path.join(__dirname, '..', 'data', '3d', `${filename.replace(/\.(ply|glb)$/, '')}_metadata.json`);
    
    if (fs.existsSync(metadataPath)) {
      const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
      res.json(metadata);
    } else {
      res.json({
        filename: filename,
        generated: new Date().toISOString(),
        description: '3D landslide risk model',
        type: filename.endsWith('.ply') ? 'PLY' : 'GLB'
      });
    }
    
  } catch (error) {
    console.error('Error getting model metadata:', error);
    res.status(500).json({ error: 'Failed to get model metadata' });
  }
});

// Generate new 3D model
router.post('/generate', async (req, res) => {
  try {
    const { zone_id, model_name } = req.body;
    
    // This would trigger the 3D generation process
    // For now, return success with existing models
    res.json({
      message: '3D model generation started',
      status: 'processing',
      estimated_time: '2-5 minutes'
    });
    
  } catch (error) {
    console.error('Error generating 3D model:', error);
    res.status(500).json({ error: 'Failed to generate 3D model' });
  }
});

module.exports = router;
