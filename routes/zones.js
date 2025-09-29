// Zones API routes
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

// Get all zones
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id, name, district, area_km2, population, risk_level,
        latitude as lat,
        longitude as lon,
        created_at, updated_at
      FROM zones
      ORDER BY name
    `);
    
    res.json({
      zones: result.rows,
      total: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching zones:', error);
    res.status(500).json({ error: 'Failed to fetch zones' });
  }
});

// Get zone by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        id, name, district, area_km2, population, risk_level,
        ST_AsGeoJSON(geometry) as geometry_geojson,
        ST_AsGeoJSON(centroid) as centroid_geojson,
        ST_X(centroid) as lon,
        ST_Y(centroid) as lat,
        created_at, updated_at
      FROM zones
      WHERE id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Zone not found' });
    }
    
    res.json({
      zone: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error fetching zone:', error);
    res.status(500).json({ error: 'Failed to fetch zone' });
  }
});

// Create new zone
router.post('/', async (req, res) => {
  try {
    const { name, district, geometry, centroid, area_km2, population, risk_level } = req.body;
    
    if (!name || !geometry) {
      return res.status(400).json({ error: 'Name and geometry are required' });
    }
    
    const result = await pool.query(`
      INSERT INTO zones (name, district, geometry, centroid, area_km2, population, risk_level)
      VALUES ($1, $2, ST_GeomFromText($3, 4326), ST_GeomFromText($4, 4326), $5, $6, $7)
      RETURNING id, name, district, area_km2, population, risk_level, created_at
    `, [
      name,
      district || null,
      geometry,
      centroid || null,
      area_km2 || null,
      population || null,
      risk_level || 'Unknown'
    ]);
    
    res.status(201).json({
      message: 'Zone created successfully',
      zone: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error creating zone:', error);
    res.status(500).json({ error: 'Failed to create zone' });
  }
});

// Update zone
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, district, geometry, centroid, area_km2, population, risk_level } = req.body;
    
    const result = await pool.query(`
      UPDATE zones 
      SET 
        name = COALESCE($2, name),
        district = COALESCE($3, district),
        geometry = COALESCE(ST_GeomFromText($4, 4326), geometry),
        centroid = COALESCE(ST_GeomFromText($5, 4326), centroid),
        area_km2 = COALESCE($6, area_km2),
        population = COALESCE($7, population),
        risk_level = COALESCE($8, risk_level),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, name, district, area_km2, population, risk_level, updated_at
    `, [id, name, district, geometry, centroid, area_km2, population, risk_level]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Zone not found' });
    }
    
    res.json({
      message: 'Zone updated successfully',
      zone: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error updating zone:', error);
    res.status(500).json({ error: 'Failed to update zone' });
  }
});

// Delete zone
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      DELETE FROM zones 
      WHERE id = $1
      RETURNING id, name
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Zone not found' });
    }
    
    res.json({
      message: 'Zone deleted successfully',
      deleted_zone: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error deleting zone:', error);
    res.status(500).json({ error: 'Failed to delete zone' });
  }
});

// Get zones with recent landslide events
router.get('/:id/events', async (req, res) => {
  try {
    const { id } = req.params;
    const { days = 365 } = req.query;
    
    const result = await pool.query(`
      SELECT 
        le.id, le.event_date, le.severity, le.casualties, le.damage_estimate,
        le.source, le.description, le.created_at,
        ST_X(le.location) as lon,
        ST_Y(le.location) as lat
      FROM landslide_events le
      WHERE le.zone_id = $1 
        AND le.event_date >= CURRENT_DATE - INTERVAL '${days} days'
      ORDER BY le.event_date DESC
    `, [id]);
    
    res.json({
      zone_id: id,
      events: result.rows,
      period_days: parseInt(days),
      total_events: result.rows.length
    });
    
  } catch (error) {
    console.error('Error fetching zone events:', error);
    res.status(500).json({ error: 'Failed to fetch zone events' });
  }
});

// Get zones with risk statistics
router.get('/stats/risk', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        risk_level,
        COUNT(*) as zone_count,
        SUM(area_km2) as total_area,
        SUM(population) as total_population,
        AVG(area_km2) as avg_area,
        AVG(population) as avg_population
      FROM zones
      GROUP BY risk_level
      ORDER BY 
        CASE risk_level 
          WHEN 'High' THEN 1 
          WHEN 'Medium' THEN 2 
          WHEN 'Low' THEN 3 
          ELSE 4 
        END
    `);
    
    res.json({
      risk_statistics: result.rows,
      total_zones: result.rows.reduce((sum, row) => sum + parseInt(row.zone_count), 0)
    });
    
  } catch (error) {
    console.error('Error fetching risk statistics:', error);
    res.status(500).json({ error: 'Failed to fetch risk statistics' });
  }
});

// Search zones by name or district
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;
    
    const result = await pool.query(`
      SELECT 
        id, name, district, area_km2, population, risk_level,
        ST_X(centroid) as lon,
        ST_Y(centroid) as lat
      FROM zones
      WHERE 
        LOWER(name) LIKE LOWER($1) OR 
        LOWER(district) LIKE LOWER($1)
      ORDER BY name
    `, [`%${query}%`]);
    
    res.json({
      query: query,
      zones: result.rows,
      total: result.rows.length
    });
    
  } catch (error) {
    console.error('Error searching zones:', error);
    res.status(500).json({ error: 'Failed to search zones' });
  }
});

module.exports = router;
