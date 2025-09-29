#!/usr/bin/env node
/**
 * check_database_data.js
 * Check database for sample or fake data and identify what needs to be removed
 */

const { Pool } = require('pg');
require('dotenv').config();

class DatabaseDataChecker {
  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'kerala_landslide_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'root'
    });
  }

  async checkAllTables() {
    console.log('🔍 Checking database for sample/fake data...\n');
    
    const tables = [
      'zones',
      'landslide_events', 
      'forecast_data',
      'risk_predictions',
      'satellite_data',
      'user_annotations',
      'alerts',
      'environmental_data',
      'risk_assessments',
      'users'
    ];

    for (const table of tables) {
      await this.checkTable(table);
    }
  }

  async checkTable(tableName) {
    try {
      // Check if table exists
      const tableExists = await this.pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        );
      `, [tableName]);

      if (!tableExists.rows[0].exists) {
        console.log(`⚠️ Table '${tableName}' does not exist`);
        return;
      }

      // Get row count
      const countResult = await this.pool.query(`SELECT COUNT(*) FROM ${tableName}`);
      const rowCount = parseInt(countResult.rows[0].count);

      console.log(`📊 Table: ${tableName}`);
      console.log(`   Rows: ${rowCount}`);

      if (rowCount === 0) {
        console.log(`   Status: ✅ Empty (no data to check)\n`);
        return;
      }

      // Get sample data to analyze
      const sampleResult = await this.pool.query(`SELECT * FROM ${tableName} LIMIT 5`);
      const sampleData = sampleResult.rows;

      // Analyze for sample/fake data patterns
      const analysis = this.analyzeData(tableName, sampleData);
      
      console.log(`   Analysis: ${analysis.status}`);
      if (analysis.details) {
        console.log(`   Details: ${analysis.details}`);
      }
      if (analysis.sampleRecords > 0) {
        console.log(`   ⚠️ Found ${analysis.sampleRecords} sample/fake records`);
      }
      console.log('');

    } catch (error) {
      console.log(`❌ Error checking table '${tableName}': ${error.message}\n`);
    }
  }

  analyzeData(tableName, data) {
    if (!data || data.length === 0) {
      return { status: 'Empty', sampleRecords: 0 };
    }

    let sampleRecords = 0;
    let details = [];

    switch (tableName) {
      case 'zones':
        // Check for sample zones like Wayanad, Idukki, Thiruvananthapuram
        const sampleZones = ['Wayanad', 'Idukki', 'Thiruvananthapuram'];
        data.forEach(row => {
          if (sampleZones.includes(row.name) || 
              row.name?.toLowerCase().includes('sample') ||
              row.name?.toLowerCase().includes('test')) {
            sampleRecords++;
          }
        });
        if (sampleRecords > 0) {
          details.push(`Contains sample zones: ${data.map(r => r.name).join(', ')}`);
        }
        break;

      case 'landslide_events':
        // Check for sample events with specific dates or descriptions
        data.forEach(row => {
          if (row.description?.toLowerCase().includes('sample') ||
              row.description?.toLowerCase().includes('test') ||
              row.source === 'NASA GLC' ||
              row.source === 'NRSC' ||
              (row.event_date && row.event_date.includes('2021-08-15')) ||
              (row.event_date && row.event_date.includes('2020-07-20'))) {
            sampleRecords++;
          }
        });
        if (sampleRecords > 0) {
          details.push(`Contains sample events with sources: ${data.map(r => r.source).join(', ')}`);
        }
        break;

      case 'forecast_data':
        // Check for sample forecast data
        data.forEach(row => {
          if (row.source?.toLowerCase().includes('sample') ||
              row.source?.toLowerCase().includes('test') ||
              row.source === 'mock' ||
              row.source === 'simulated') {
            sampleRecords++;
          }
        });
        break;

      case 'risk_predictions':
        // Check for sample predictions
        data.forEach(row => {
          if (row.model_version?.toLowerCase().includes('sample') ||
              row.model_version?.toLowerCase().includes('test') ||
              row.model_version?.toLowerCase().includes('mock')) {
            sampleRecords++;
          }
        });
        break;

      case 'satellite_data':
        // Check for sample satellite data
        data.forEach(row => {
          if (row.source?.toLowerCase().includes('sample') ||
              row.source?.toLowerCase().includes('test') ||
              row.source === 'mock' ||
              row.source === 'simulated') {
            sampleRecords++;
          }
        });
        break;

      case 'user_annotations':
        // Check for sample annotations
        data.forEach(row => {
          if (row.annotation_type?.toLowerCase().includes('sample') ||
              row.annotation_type?.toLowerCase().includes('test')) {
            sampleRecords++;
          }
        });
        break;

      default:
        // Generic check for sample/test data
        data.forEach(row => {
          Object.values(row).forEach(value => {
            if (typeof value === 'string' && 
                (value.toLowerCase().includes('sample') ||
                 value.toLowerCase().includes('test') ||
                 value.toLowerCase().includes('mock') ||
                 value.toLowerCase().includes('fake'))) {
              sampleRecords++;
            }
          });
        });
    }

    let status = '✅ Real data';
    if (sampleRecords > 0) {
      status = '⚠️ Contains sample/fake data';
    } else if (data.length > 0) {
      status = '✅ Appears to be real data';
    }

    return {
      status,
      sampleRecords,
      details: details.length > 0 ? details.join('; ') : null
    };
  }

  async getDetailedAnalysis() {
    console.log('\n🔍 Detailed Analysis of Sample Data...\n');
    
    const queries = [
      {
        table: 'zones',
        query: `SELECT id, name, district, risk_level FROM zones WHERE 
                name ILIKE '%sample%' OR name ILIKE '%test%' OR 
                name IN ('Wayanad', 'Idukki', 'Thiruvananthapuram')`
      },
      {
        table: 'landslide_events',
        query: `SELECT id, event_date, severity, source, description FROM landslide_events WHERE 
                description ILIKE '%sample%' OR description ILIKE '%test%' OR
                source IN ('NASA GLC', 'NRSC') OR
                event_date IN ('2021-08-15', '2020-07-20')`
      },
      {
        table: 'forecast_data',
        query: `SELECT id, forecast_date, source FROM forecast_data WHERE 
                source ILIKE '%sample%' OR source ILIKE '%test%' OR
                source IN ('mock', 'simulated')`
      },
      {
        table: 'risk_predictions',
        query: `SELECT id, prediction_date, model_version FROM risk_predictions WHERE 
                model_version ILIKE '%sample%' OR model_version ILIKE '%test%' OR
                model_version ILIKE '%mock%'`
      },
      {
        table: 'satellite_data',
        query: `SELECT id, acquisition_date, source FROM satellite_data WHERE 
                source ILIKE '%sample%' OR source ILIKE '%test%' OR
                source IN ('mock', 'simulated')`
      }
    ];

    for (const { table, query } of queries) {
      try {
        const result = await this.pool.query(query);
        if (result.rows.length > 0) {
          console.log(`📋 ${table.toUpperCase()} - Sample Data Found:`);
          result.rows.forEach((row, index) => {
            console.log(`   ${index + 1}. ${JSON.stringify(row, null, 2)}`);
          });
          console.log('');
        }
      } catch (error) {
        console.log(`❌ Error querying ${table}: ${error.message}`);
      }
    }
  }

  async run() {
    try {
      await this.checkAllTables();
      await this.getDetailedAnalysis();
      
      console.log('✅ Database data analysis complete!');
      console.log('\n📝 Next steps:');
      console.log('1. Review the analysis above');
      console.log('2. Run cleanup script to remove sample data');
      console.log('3. Verify database is clean');
      
    } catch (error) {
      console.error('❌ Error during database analysis:', error);
    } finally {
      await this.pool.end();
    }
  }
}

// Run if called directly
if (require.main === module) {
  const checker = new DatabaseDataChecker();
  checker.run();
}

module.exports = DatabaseDataChecker;
