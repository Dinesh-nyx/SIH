// Risk prediction API routes
const express = require('express');
const { Pool } = require('pg');

const router = express.Router();

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'kerala_landslide_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'root'
});

// Get risk predictions for a specific location
router.get('/location/:lat/:lon', async (req, res) => {
  try {
    const { lat, lon } = req.params;
    const { radius = 1000 } = req.query; // radius in meters
    
    const latNum = parseFloat(lat);
    const lonNum = parseFloat(lon);
    
    if (isNaN(latNum) || isNaN(lonNum)) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }
    
    // Find nearby risk predictions
    const result = await pool.query(`
      SELECT 
        rp.id, rp.prediction_date, rp.risk_level, rp.probability,
        rp.model_version, rp.features, rp.created_at, rp.latitude, rp.longitude
      FROM risk_predictions rp
      WHERE ABS(rp.latitude - $1) < 0.1 AND ABS(rp.longitude - $2) < 0.1
      ORDER BY rp.prediction_date DESC
      LIMIT 10
    `, [latNum, lonNum]);
    
    res.json({
      location: { lat: latNum, lon: lonNum },
      predictions: result.rows,
      radius_meters: parseInt(radius),
      total_found: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching risk predictions:', error);
    res.status(500).json({ error: 'Failed to fetch risk predictions' });
  }
});

// Get risk predictions for a zone
router.get('/zone/:zoneId', async (req, res) => {
  try {
    const { zoneId } = req.params;
    const { days = 30 } = req.query;
    
    const result = await pool.query(`
      SELECT 
        rp.id, rp.prediction_date, rp.risk_level, rp.probability,
        rp.model_version, rp.features, rp.created_at,
        ST_X(rp.location) as lon,
        ST_Y(rp.location) as lat
      FROM risk_predictions rp
      WHERE rp.zone_id = $1 
        AND rp.prediction_date >= CURRENT_DATE - INTERVAL '${days} days'
      ORDER BY rp.prediction_date DESC
    `, [zoneId]);
    
    res.json({
      zone_id: zoneId,
      predictions: result.rows,
      period_days: parseInt(days),
      total_predictions: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching zone risk predictions:', error);
    res.status(500).json({ error: 'Failed to fetch zone risk predictions' });
  }
});

// Store new risk prediction
router.post('/', async (req, res) => {
  try {
    const { 
      prediction_date, 
      location, 
      risk_level, 
      probability, 
      model_version, 
      features, 
      zone_id 
    } = req.body;
    
    if (!location || !risk_level || probability === undefined) {
      return res.status(400).json({ 
        error: 'Location, risk_level, and probability are required' 
      });
    }
    
    const { lat, lon } = location;
    
    const result = await pool.query(`
      INSERT INTO risk_predictions (
        prediction_date, location, risk_level, probability,
        model_version, features, zone_id
      ) VALUES ($1, $2, ST_GeomFromText($3, 4326), $4, $5, $6, $7)
      RETURNING id, prediction_date, risk_level, probability, created_at
    `, [
      prediction_date || new Date().toISOString().split('T')[0],
      `POINT(${lon} ${lat})`,
      risk_level,
      probability,
      model_version || 'v1.0',
      features ? JSON.stringify(features) : null,
      zone_id || null
    ]);
    
    res.status(201).json({
      message: 'Risk prediction stored successfully',
      prediction: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error storing risk prediction:', error);
    res.status(500).json({ error: 'Failed to store risk prediction' });
  }
});

// Get risk statistics
router.get('/stats', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    // Overall risk statistics
    const riskStats = await pool.query(`
      SELECT 
        risk_level,
        COUNT(*) as prediction_count,
        AVG(probability) as avg_probability,
        MIN(probability) as min_probability,
        MAX(probability) as max_probability
      FROM risk_predictions
      WHERE prediction_date >= CURRENT_DATE - INTERVAL '${days} days'
      GROUP BY risk_level
      ORDER BY 
        CASE risk_level 
          WHEN 'High' THEN 1 
          WHEN 'Medium' THEN 2 
          WHEN 'Low' THEN 3 
          ELSE 4 
        END
    `);
    
    // Recent predictions count
    const recentCount = await pool.query(`
      SELECT COUNT(*) as total_predictions
      FROM risk_predictions
      WHERE prediction_date >= CURRENT_DATE - INTERVAL '${days} days'
    `);
    
    // Model versions used
    const modelVersions = await pool.query(`
      SELECT 
        model_version,
        COUNT(*) as usage_count
      FROM risk_predictions
      WHERE prediction_date >= CURRENT_DATE - INTERVAL '${days} days'
      GROUP BY model_version
      ORDER BY usage_count DESC
    `);
    
    res.json({
      period_days: parseInt(days),
      risk_statistics: riskStats.rows,
      total_predictions: parseInt(recentCount.rows[0].total_predictions),
      model_versions: modelVersions.rows
    });
    
  } catch (error) {
    console.error('Error fetching risk statistics:', error);
    res.status(500).json({ error: 'Failed to fetch risk statistics' });
  }
});

// Batch store risk predictions
router.post('/batch', async (req, res) => {
  try {
    const { predictions } = req.body;
    
    if (!predictions || !Array.isArray(predictions)) {
      return res.status(400).json({ error: 'Predictions array is required' });
    }
    
    const insertPromises = predictions.map(async (prediction) => {
      const { 
        prediction_date, 
        location, 
        risk_level, 
        probability, 
        model_version, 
        features, 
        zone_id 
      } = prediction;
      
      if (!location || !risk_level || probability === undefined) {
        return null;
      }
      
      const { lat, lon } = location;
      
      return pool.query(`
        INSERT INTO risk_predictions (
          prediction_date, location, risk_level, probability,
          model_version, features, zone_id
        ) VALUES ($1, $2, ST_GeomFromText($3, 4326), $4, $5, $6, $7)
        ON CONFLICT DO NOTHING
      `, [
        prediction_date || new Date().toISOString().split('T')[0],
        `POINT(${lon} ${lat})`,
        risk_level,
        probability,
        model_version || 'v1.0',
        features ? JSON.stringify(features) : null,
        zone_id || null
      ]);
    });
    
    await Promise.all(insertPromises.filter(p => p !== null));
    
    res.json({
      message: 'Risk predictions stored successfully',
      predictions_processed: predictions.length
    });
    
  } catch (error) {
    console.error('Error storing batch risk predictions:', error);
    res.status(500).json({ error: 'Failed to store batch risk predictions' });
  }
});

// Get risk heatmap data for visualization
router.get('/heatmap', async (req, res) => {
  try {
    const { 
      bounds, 
      zoom = 8, 
      days = 7 
    } = req.query;
    
    let boundsFilter = '';
    if (bounds) {
      const { north, south, east, west } = JSON.parse(bounds);
      boundsFilter = `
        AND ST_Within(location, ST_MakeEnvelope(${west}, ${south}, ${east}, ${north}, 4326))
      `;
    }
    
    const result = await pool.query(`
      SELECT 
        ST_X(location) as lon,
        ST_Y(location) as lat,
        risk_level,
        probability,
        prediction_date
      FROM risk_predictions
      WHERE prediction_date >= CURRENT_DATE - INTERVAL '${days} days'
      ${boundsFilter}
      ORDER BY prediction_date DESC
    `);
    
    res.json({
      heatmap_data: result.rows,
      bounds: bounds ? JSON.parse(bounds) : null,
      zoom: parseInt(zoom),
      period_days: parseInt(days),
      total_points: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching heatmap data:', error);
    res.status(500).json({ error: 'Failed to fetch heatmap data' });
  }
});

// Delete old risk predictions
router.delete('/cleanup/:days', async (req, res) => {
  try {
    const { days } = req.params;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
    
    const result = await pool.query(`
      DELETE FROM risk_predictions
      WHERE prediction_date < $1
    `, [cutoffDate.toISOString().split('T')[0]]);
    
    res.json({
      message: 'Old risk predictions cleaned up',
      deleted_count: result.rowCount,
      cutoff_date: cutoffDate.toISOString().split('T')[0]
    });
    
  } catch (error) {
    console.error('Error cleaning up risk predictions:', error);
    res.status(500).json({ error: 'Failed to cleanup risk predictions' });
  }
});

// Store new risk predictions
router.post('/predictions', async (req, res) => {
  try {
    const { predictions } = req.body;
    
    if (!predictions || !Array.isArray(predictions)) {
      return res.status(400).json({ error: 'Predictions array is required' });
    }
    
    const insertPromises = predictions.map(async (prediction) => {
      const { zone_id, zone_name, risk_level, probability, factors } = prediction;
      
      // Get zone coordinates
      const zoneResult = await pool.query(
        'SELECT latitude, longitude FROM zones WHERE id = $1',
        [zone_id]
      );
      
      if (zoneResult.rows.length === 0) {
        throw new Error(`Zone ${zone_id} not found`);
      }
      
      const { latitude, longitude } = zoneResult.rows[0];
      
      await pool.query(`
        INSERT INTO risk_predictions (
          prediction_date, latitude, longitude, risk_level, probability,
          model_version, features, zone_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT DO NOTHING
      `, [
        new Date().toISOString().split('T')[0],
        latitude,
        longitude,
        risk_level,
        probability,
        'forecast-analysis-v1.0',
        JSON.stringify(factors),
        zone_id
      ]);
    });
    
    await Promise.all(insertPromises);
    
    res.json({
      message: 'Risk predictions stored successfully',
      predictions_count: predictions.length
    });
    
  } catch (error) {
    console.error('Error storing risk predictions:', error);
    res.status(500).json({ error: 'Failed to store risk predictions' });
  }
});

module.exports = router;
