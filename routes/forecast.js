// Forecast API routes
const express = require('express');
const { Pool } = require('pg');
const ForecastFetcher = require('../scripts/fetch_forecast');

const router = express.Router();

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'kerala_landslide_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'root'
});

// Get current forecast for a specific location
router.get('/location/:lat/:lon', async (req, res) => {
  try {
    const { lat, lon } = req.params;
    const latNum = parseFloat(lat);
    const lonNum = parseFloat(lon);
    
    if (isNaN(latNum) || isNaN(lonNum)) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }
    
    const fetcher = new ForecastFetcher();
    const forecast = await fetcher.fetchDailyPrecip(latNum, lonNum);
    
    res.json({
      location: { lat: latNum, lon: lonNum },
      forecast: forecast,
      generated_at: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error fetching forecast:', error);
    res.status(500).json({ error: 'Failed to fetch forecast' });
  }
});

// Get forecast for all zones
router.get('/zones', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, district, latitude as lat, longitude as lon
      FROM zones
      ORDER BY name
    `);
    
    const zones = result.rows;
    const fetcher = new ForecastFetcher();
    
    // Fetch forecast for each zone centroid
    const forecasts = await Promise.all(
      zones.map(async (zone) => {
        try {
          const forecast = await fetcher.fetchDailyPrecip(zone.lat, zone.lon);
          return {
            zone_id: zone.id,
            zone_name: zone.name,
            district: zone.district,
            location: { lat: zone.lat, lon: zone.lon },
            forecast: forecast
          };
        } catch (error) {
          console.error(`Error fetching forecast for zone ${zone.name}:`, error);
          return {
            zone_id: zone.id,
            zone_name: zone.name,
            district: zone.district,
            location: { lat: zone.lat, lon: zone.lon },
            forecast: null,
            error: error.message
          };
        }
      })
    );
    
    res.json({
      forecasts: forecasts,
      generated_at: new Date().toISOString(),
      total_zones: zones.length
    });
    
  } catch (error) {
    console.error('Error fetching zone forecasts:', error);
    res.status(500).json({ error: 'Failed to fetch zone forecasts' });
  }
});

// Store forecast data in database
router.post('/store', async (req, res) => {
  try {
    const { forecasts, forecast_date } = req.body;
    
    if (!forecasts || !Array.isArray(forecasts)) {
      return res.status(400).json({ error: 'Invalid forecasts data' });
    }
    
    const targetDate = forecast_date || new Date().toISOString().split('T')[0];
    
    // Insert forecast data
    const insertPromises = forecasts.map(async (forecast) => {
      if (!forecast.location || !forecast.forecast) return;
      
      const { lat, lon } = forecast.location;
      const { totalPrecip, rainyDays, maxDailyPrecip } = forecast.forecast;
      
      await pool.query(`
        INSERT INTO forecast_data (
          forecast_date, target_date, latitude, longitude, total_precipitation,
          rainy_days, max_daily_precipitation, source
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT DO NOTHING
      `, [
        new Date().toISOString().split('T')[0],
        targetDate,
        lat,
        lon,
        totalPrecip,
        rainyDays,
        maxDailyPrecip,
        'Open-Meteo'
      ]);
    });
    
    await Promise.all(insertPromises);
    
    res.json({
      message: 'Forecast data stored successfully',
      records_inserted: forecasts.length,
      forecast_date: targetDate
    });
    
  } catch (error) {
    console.error('Error storing forecast data:', error);
    res.status(500).json({ error: 'Failed to store forecast data' });
  }
});

// Get historical forecast data
router.get('/history/:days', async (req, res) => {
  try {
    const days = parseInt(req.params.days) || 7;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const result = await pool.query(`
      SELECT 
        forecast_date,
        target_date,
        longitude as lon,
        latitude as lat,
        total_precipitation,
        rainy_days,
        max_daily_precipitation,
        source
      FROM forecast_data
      WHERE forecast_date >= $1
      ORDER BY forecast_date DESC, target_date DESC
    `, [startDate.toISOString().split('T')[0]]);
    
    res.json({
      forecasts: result.rows,
      period_days: days,
      start_date: startDate.toISOString().split('T')[0],
      end_date: new Date().toISOString().split('T')[0]
    });
    
  } catch (error) {
    console.error('Error fetching forecast history:', error);
    res.status(500).json({ error: 'Failed to fetch forecast history' });
  }
});

// Trigger forecast fetch and storage
router.post('/fetch-and-store', async (req, res) => {
  try {
    console.log('Starting forecast fetch and store process...');
    
    const fetcher = new ForecastFetcher();
    
    // Get all zones
    const zonesResult = await pool.query(`
      SELECT id, name, district, longitude as lon, latitude as lat
      FROM zones
    `);
    
    const zones = zonesResult.rows;
    
    // Fetch forecasts for all zones
    const forecasts = [];
    for (const zone of zones) {
      try {
        const forecast = await fetcher.fetchDailyPrecip(zone.lat, zone.lon);
        forecasts.push({
          zone_id: zone.id,
          zone_name: zone.name,
          location: { lat: zone.lat, lon: zone.lon },
          forecast: forecast
        });
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error fetching forecast for zone ${zone.name}:`, error);
      }
    }
    
    // Store in database
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 7); // 7 days ahead
    
    const insertPromises = forecasts.map(async (forecast) => {
      const { lat, lon } = forecast.location;
      const { totalPrecip, rainyDays, maxDailyPrecip } = forecast.forecast;
      
      await pool.query(`
        INSERT INTO forecast_data (
          forecast_date, target_date, latitude, longitude, total_precipitation,
          rainy_days, max_daily_precipitation, source
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT DO NOTHING
      `, [
        new Date().toISOString().split('T')[0],
        targetDate.toISOString().split('T')[0],
        lat,
        lon,
        totalPrecip,
        rainyDays,
        maxDailyPrecip,
        'Open-Meteo'
      ]);
    });
    
    await Promise.all(insertPromises);
    
    res.json({
      message: 'Forecast fetch and store completed',
      zones_processed: zones.length,
      forecasts_stored: forecasts.length,
      target_date: targetDate.toISOString().split('T')[0]
    });
    
  } catch (error) {
    console.error('Error in fetch and store process:', error);
    res.status(500).json({ error: 'Failed to fetch and store forecasts' });
  }
});

module.exports = router;
