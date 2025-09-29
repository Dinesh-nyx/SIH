#!/usr/bin/env node
/**
 * setup_database_simple.js
 * Simplified database setup without PostGIS dependency
 * Usage: node scripts/setup_database_simple.js
 */

const { Pool } = require('pg');
require('dotenv').config();

class SimpleDatabaseSetup {
  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: 'postgres', // Connect to default database first
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'root'
    });
  }

  async createDatabase() {
    const dbName = process.env.DB_NAME || 'kerala_landslide_db';
    
    try {
      // Check if database exists
      const result = await this.pool.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [dbName]
      );
      
      if (result.rows.length === 0) {
        console.log(`Creating database: ${dbName}`);
        await this.pool.query(`CREATE DATABASE ${dbName}`);
        console.log(`Database ${dbName} created successfully`);
      } else {
        console.log(`Database ${dbName} already exists`);
      }
      
      return dbName;
    } catch (error) {
      console.error('Error creating database:', error);
      throw error;
    }
  }

  async createTables(dbName) {
    // Create new pool for the specific database
    const dbPool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: dbName,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'root'
    });

    try {
      console.log('Creating tables (without PostGIS)...');

      // Create zones table (simplified without geometry)
      console.log('Creating zones table...');
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS zones (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          district VARCHAR(255),
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          area_km2 DECIMAL,
          population INTEGER,
          risk_level VARCHAR(50),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create landslide_events table (simplified without geometry)
      console.log('Creating landslide_events table...');
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS landslide_events (
          id SERIAL PRIMARY KEY,
          event_date DATE NOT NULL,
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          severity VARCHAR(50),
          casualties INTEGER DEFAULT 0,
          damage_estimate DECIMAL,
          source VARCHAR(255),
          description TEXT,
          zone_id INTEGER REFERENCES zones(id),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create forecast_data table (simplified without geometry)
      console.log('Creating forecast_data table...');
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS forecast_data (
          id SERIAL PRIMARY KEY,
          forecast_date DATE NOT NULL,
          target_date DATE NOT NULL,
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          total_precipitation DECIMAL,
          rainy_days INTEGER,
          max_daily_precipitation DECIMAL,
          temperature_min DECIMAL,
          temperature_max DECIMAL,
          humidity DECIMAL,
          wind_speed DECIMAL,
          source VARCHAR(100),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create risk_predictions table (simplified without geometry)
      console.log('Creating risk_predictions table...');
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS risk_predictions (
          id SERIAL PRIMARY KEY,
          prediction_date DATE NOT NULL,
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          risk_level VARCHAR(50) NOT NULL,
          probability DECIMAL NOT NULL,
          model_version VARCHAR(100),
          features JSONB,
          zone_id INTEGER REFERENCES zones(id),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create satellite_data table (simplified without geometry)
      console.log('Creating satellite_data table...');
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS satellite_data (
          id SERIAL PRIMARY KEY,
          acquisition_date DATE NOT NULL,
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          ndvi DECIMAL,
          ndwi DECIMAL,
          bsi DECIMAL,
          elevation DECIMAL,
          slope DECIMAL,
          aspect DECIMAL,
          landcover_class VARCHAR(100),
          source VARCHAR(100),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create user_annotations table (simplified without geometry)
      console.log('Creating user_annotations table...');
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS user_annotations (
          id SERIAL PRIMARY KEY,
          user_id VARCHAR(255),
          annotation_type VARCHAR(100) NOT NULL,
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          properties JSONB,
          confidence DECIMAL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Create indexes for better performance
      console.log('Creating indexes...');
      await dbPool.query(`
        CREATE INDEX IF NOT EXISTS idx_zones_lat_lon ON zones (latitude, longitude);
        CREATE INDEX IF NOT EXISTS idx_landslide_events_lat_lon ON landslide_events (latitude, longitude);
        CREATE INDEX IF NOT EXISTS idx_landslide_events_date ON landslide_events (event_date);
        CREATE INDEX IF NOT EXISTS idx_forecast_data_lat_lon ON forecast_data (latitude, longitude);
        CREATE INDEX IF NOT EXISTS idx_forecast_data_dates ON forecast_data (forecast_date, target_date);
        CREATE INDEX IF NOT EXISTS idx_risk_predictions_lat_lon ON risk_predictions (latitude, longitude);
        CREATE INDEX IF NOT EXISTS idx_risk_predictions_date ON risk_predictions (prediction_date);
        CREATE INDEX IF NOT EXISTS idx_satellite_data_lat_lon ON satellite_data (latitude, longitude);
        CREATE INDEX IF NOT EXISTS idx_satellite_data_date ON satellite_data (acquisition_date);
        CREATE INDEX IF NOT EXISTS idx_user_annotations_lat_lon ON user_annotations (latitude, longitude);
      `);

      console.log('All tables and indexes created successfully');
      
      await dbPool.end();
    } catch (error) {
      console.error('Error creating tables:', error);
      await dbPool.end();
      throw error;
    }
  }

  async insertSampleData(dbName) {
    // Sample data insertion removed - system now works with real-time data only
    console.log('Sample data insertion skipped - using real-time data sources only');
    return;
  }

  async run() {
    try {
      console.log('Setting up Kerala Landslide Risk Database (Simplified)...');
      
      // Create database
      const dbName = await this.createDatabase();
      
      // Create tables
      await this.createTables(dbName);
      
      // Insert sample data
      await this.insertSampleData(dbName);
      
      console.log('\nDatabase setup completed successfully!');
      console.log(`Database: ${dbName}`);
      console.log('Tables created: zones, landslide_events, forecast_data, risk_predictions, satellite_data, user_annotations');
      console.log('Note: This is a simplified version without PostGIS geometry support');
      console.log('For full spatial functionality, install PostGIS extension');
      console.log('Sample data insertion skipped - system configured for real-time data only');
      
    } catch (error) {
      console.error('Database setup failed:', error);
      process.exit(1);
    } finally {
      await this.pool.end();
    }
  }
}

// Run if called directly
if (require.main === module) {
  const setup = new SimpleDatabaseSetup();
  setup.run();
}

module.exports = SimpleDatabaseSetup;
