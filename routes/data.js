// Data management API routes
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

// Get all data overview
router.get('/', async (req, res) => {
  try {
    // Get data statistics
    const zones = await pool.query('SELECT COUNT(*) as count FROM zones');
    const events = await pool.query('SELECT COUNT(*) as count FROM landslide_events');
    const forecasts = await pool.query('SELECT COUNT(*) as count FROM forecast_data');
    const predictions = await pool.query('SELECT COUNT(*) as count FROM risk_predictions');
    
    res.json({
      overview: {
        zones: zones.rows[0].count,
        landslide_events: events.rows[0].count,
        forecast_data: forecasts.rows[0].count,
        risk_predictions: predictions.rows[0].count
      },
      endpoints: {
        events: '/api/data/events',
        zones: '/api/zones/',
        forecasts: '/api/forecast/',
        risk: '/api/risk/'
      },
      generated_at: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching data overview:', error);
    res.status(500).json({ error: 'Failed to fetch data overview' });
  }
});

// Get landslide events
router.get('/events', async (req, res) => {
  try {
    const { 
      bounds, 
      days = 365, 
      severity, 
      limit = 100 
    } = req.query;
    
    let boundsFilter = '';
    if (bounds) {
      const { north, south, east, west } = JSON.parse(bounds);
      boundsFilter = `
        AND ST_Within(location, ST_MakeEnvelope(${west}, ${south}, ${east}, ${north}, 4326))
      `;
    }
    
    let severityFilter = '';
    if (severity) {
      severityFilter = `AND severity = '${severity}'`;
    }
    
    const result = await pool.query(`
      SELECT 
        id, event_date, severity, casualties, damage_estimate,
        source, description, created_at,
        ST_X(location) as lon,
        ST_Y(location) as lat,
        zone_id
      FROM landslide_events
      WHERE event_date >= CURRENT_DATE - INTERVAL '${days} days'
      ${boundsFilter}
      ${severityFilter}
      ORDER BY event_date DESC
      LIMIT $1
    `, [parseInt(limit)]);
    
    res.json({
      events: result.rows,
      total: result.rows.length,
      filters: {
        bounds: bounds ? JSON.parse(bounds) : null,
        days: parseInt(days),
        severity: severity || null,
        limit: parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching landslide events:', error);
    res.status(500).json({ error: 'Failed to fetch landslide events' });
  }
});

// Add new landslide event
router.post('/events', async (req, res) => {
  try {
    const { 
      event_date, 
      location, 
      severity, 
      casualties = 0, 
      damage_estimate, 
      source, 
      description, 
      zone_id 
    } = req.body;
    
    if (!event_date || !location || !severity) {
      return res.status(400).json({ 
        error: 'Event date, location, and severity are required' 
      });
    }
    
    const { lat, lon } = location;
    
    const result = await pool.query(`
      INSERT INTO landslide_events (
        event_date, location, severity, casualties, damage_estimate,
        source, description, zone_id
      ) VALUES ($1, ST_GeomFromText($2, 4326), $3, $4, $5, $6, $7, $8)
      RETURNING id, event_date, severity, casualties, created_at
    `, [
      event_date,
      `POINT(${lon} ${lat})`,
      severity,
      casualties,
      damage_estimate || null,
      source || 'Manual Entry',
      description || null,
      zone_id || null
    ]);
    
    res.status(201).json({
      message: 'Landslide event added successfully',
      event: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error adding landslide event:', error);
    res.status(500).json({ error: 'Failed to add landslide event' });
  }
});

// Get satellite data
router.get('/satellite', async (req, res) => {
  try {
    const { 
      bounds, 
      days = 30, 
      limit = 1000 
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
        id, acquisition_date, ndvi, ndwi, bsi, elevation, slope, aspect,
        landcover_class, source, created_at,
        ST_X(location) as lon,
        ST_Y(location) as lat
      FROM satellite_data
      WHERE acquisition_date >= CURRENT_DATE - INTERVAL '${days} days'
      ${boundsFilter}
      ORDER BY acquisition_date DESC
      LIMIT $1
    `, [parseInt(limit)]);
    
    res.json({
      satellite_data: result.rows,
      total: result.rows.length,
      filters: {
        bounds: bounds ? JSON.parse(bounds) : null,
        days: parseInt(days),
        limit: parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching satellite data:', error);
    res.status(500).json({ error: 'Failed to fetch satellite data' });
  }
});

// Add satellite data
router.post('/satellite', async (req, res) => {
  try {
    const { 
      acquisition_date, 
      location, 
      ndvi, 
      ndwi, 
      bsi, 
      elevation, 
      slope, 
      aspect, 
      landcover_class, 
      source 
    } = req.body;
    
    if (!acquisition_date || !location) {
      return res.status(400).json({ 
        error: 'Acquisition date and location are required' 
      });
    }
    
    const { lat, lon } = location;
    
    const result = await pool.query(`
      INSERT INTO satellite_data (
        acquisition_date, location, ndvi, ndwi, bsi, elevation, slope, aspect,
        landcover_class, source
      ) VALUES ($1, ST_GeomFromText($2, 4326), $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, acquisition_date, created_at
    `, [
      acquisition_date,
      `POINT(${lon} ${lat})`,
      ndvi || null,
      ndwi || null,
      bsi || null,
      elevation || null,
      slope || null,
      aspect || null,
      landcover_class || null,
      source || 'Manual Entry'
    ]);
    
    res.status(201).json({
      message: 'Satellite data added successfully',
      data: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error adding satellite data:', error);
    res.status(500).json({ error: 'Failed to add satellite data' });
  }
});

// Get user annotations
router.get('/annotations', async (req, res) => {
  try {
    const { 
      bounds, 
      user_id, 
      annotation_type, 
      limit = 100 
    } = req.query;
    
    let boundsFilter = '';
    if (bounds) {
      const { north, south, east, west } = JSON.parse(bounds);
      boundsFilter = `
        AND ST_Within(geometry, ST_MakeEnvelope(${west}, ${south}, ${east}, ${north}, 4326))
      `;
    }
    
    let userFilter = '';
    if (user_id) {
      userFilter = `AND user_id = '${user_id}'`;
    }
    
    let typeFilter = '';
    if (annotation_type) {
      typeFilter = `AND annotation_type = '${annotation_type}'`;
    }
    
    const result = await pool.query(`
      SELECT 
        id, user_id, annotation_type, properties, confidence,
        created_at, updated_at,
        ST_AsGeoJSON(geometry) as geometry_geojson
      FROM user_annotations
      WHERE 1=1
      ${boundsFilter}
      ${userFilter}
      ${typeFilter}
      ORDER BY created_at DESC
      LIMIT $1
    `, [parseInt(limit)]);
    
    res.json({
      annotations: result.rows,
      total: result.rows.length,
      filters: {
        bounds: bounds ? JSON.parse(bounds) : null,
        user_id: user_id || null,
        annotation_type: annotation_type || null,
        limit: parseInt(limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching user annotations:', error);
    res.status(500).json({ error: 'Failed to fetch user annotations' });
  }
});

// Add user annotation
router.post('/annotations', async (req, res) => {
  try {
    const { 
      user_id, 
      annotation_type, 
      geometry, 
      properties, 
      confidence 
    } = req.body;
    
    if (!annotation_type || !geometry) {
      return res.status(400).json({ 
        error: 'Annotation type and geometry are required' 
      });
    }
    
    const result = await pool.query(`
      INSERT INTO user_annotations (
        user_id, annotation_type, geometry, properties, confidence
      ) VALUES ($1, $2, ST_GeomFromText($3, 4326), $4, $5)
      RETURNING id, user_id, annotation_type, created_at
    `, [
      user_id || null,
      annotation_type,
      geometry,
      properties ? JSON.stringify(properties) : null,
      confidence || null
    ]);
    
    res.status(201).json({
      message: 'User annotation added successfully',
      annotation: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error adding user annotation:', error);
    res.status(500).json({ error: 'Failed to add user annotation' });
  }
});

// Get data summary statistics
router.get('/summary', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    // Count records by table
    const [zones, events, forecasts, predictions, satellite, annotations] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM zones'),
      pool.query(`SELECT COUNT(*) as count FROM landslide_events WHERE event_date >= CURRENT_DATE - INTERVAL '${days} days'`),
      pool.query(`SELECT COUNT(*) as count FROM forecast_data WHERE forecast_date >= CURRENT_DATE - INTERVAL '${days} days'`),
      pool.query(`SELECT COUNT(*) as count FROM risk_predictions WHERE prediction_date >= CURRENT_DATE - INTERVAL '${days} days'`),
      pool.query(`SELECT COUNT(*) as count FROM satellite_data WHERE acquisition_date >= CURRENT_DATE - INTERVAL '${days} days'`),
      pool.query(`SELECT COUNT(*) as count FROM user_annotations WHERE created_at >= CURRENT_DATE - INTERVAL '${days} days'`)
    ]);
    
    // Recent activity
    const recentActivity = await pool.query(`
      SELECT 
        'landslide_events' as table_name,
        COUNT(*) as count,
        MAX(event_date) as latest_date
      FROM landslide_events 
      WHERE event_date >= CURRENT_DATE - INTERVAL '${days} days'
      UNION ALL
      SELECT 
        'forecast_data' as table_name,
        COUNT(*) as count,
        MAX(forecast_date) as latest_date
      FROM forecast_data 
      WHERE forecast_date >= CURRENT_DATE - INTERVAL '${days} days'
      UNION ALL
      SELECT 
        'risk_predictions' as table_name,
        COUNT(*) as count,
        MAX(prediction_date) as latest_date
      FROM risk_predictions 
      WHERE prediction_date >= CURRENT_DATE - INTERVAL '${days} days'
      ORDER BY latest_date DESC
    `);
    
    res.json({
      period_days: parseInt(days),
      summary: {
        zones: parseInt(zones.rows[0].count),
        events: parseInt(events.rows[0].count),
        forecasts: parseInt(forecasts.rows[0].count),
        predictions: parseInt(predictions.rows[0].count),
        satellite_data: parseInt(satellite.rows[0].count),
        annotations: parseInt(annotations.rows[0].count)
      },
      recent_activity: recentActivity.rows
    });
    
  } catch (error) {
    console.error('Error fetching data summary:', error);
    res.status(500).json({ error: 'Failed to fetch data summary' });
  }
});

// Export data for analysis
router.get('/export/:table', async (req, res) => {
  try {
    const { table } = req.params;
    const { format = 'json', limit = 1000 } = req.query;
    
    const allowedTables = ['zones', 'landslide_events', 'forecast_data', 'risk_predictions', 'satellite_data', 'user_annotations'];
    
    if (!allowedTables.includes(table)) {
      return res.status(400).json({ error: 'Invalid table name' });
    }
    
    let query = `SELECT * FROM ${table} LIMIT $1`;
    
    if (table === 'zones') {
      query = `
        SELECT 
          id, name, district, area_km2, population, risk_level,
          ST_X(centroid) as lon, ST_Y(centroid) as lat,
          created_at, updated_at
        FROM ${table} 
        LIMIT $1
      `;
    } else if (table.includes('location') || table.includes('geometry')) {
      query = `
        SELECT 
          *, ST_X(location) as lon, ST_Y(location) as lat
        FROM ${table} 
        LIMIT $1
      `;
    }
    
    const result = await pool.query(query, [parseInt(limit)]);
    
    if (format === 'csv') {
      // Convert to CSV format
      const headers = Object.keys(result.rows[0] || {});
      const csvContent = [
        headers.join(','),
        ...result.rows.map(row => 
          headers.map(header => {
            const value = row[header];
            return typeof value === 'string' && value.includes(',') 
              ? `"${value}"` 
              : value;
          }).join(',')
        )
      ].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${table}_export.csv"`);
      res.send(csvContent);
    } else {
      res.json({
        table: table,
        format: format,
        data: result.rows,
        total: result.rows.length,
        limit: parseInt(limit)
      });
    }
    
  } catch (error) {
    console.error('Error exporting data:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

module.exports = router;
