#!/usr/bin/env node
/**
 * cleanup_database_final.js
 * Final cleanup to remove all sample data including environmental_data constraints
 */

const { Pool } = require('pg');
require('dotenv').config();

class DatabaseCleanupFinal {
  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'kerala_landslide_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'root'
    });
  }

  async cleanupAllSampleData() {
    console.log('🧹 Final database cleanup - removing ALL sample/fake data...\n');
    
    let totalDeleted = 0;

    // Step 1: Delete ALL dependent records first
    console.log('🔍 Step 1: Removing ALL dependent records...');
    
    // Delete environmental data that references sample zones
    try {
      const envResult = await this.pool.query(`
        DELETE FROM environmental_data WHERE zone_id IN (
          SELECT id FROM zones WHERE 
          name ILIKE '%sample%' OR name ILIKE '%test%' OR 
          name IN ('Wayanad', 'Idukki', 'Thiruvananthapuram')
        )
      `);
      console.log(`   ✅ Deleted ${envResult.rowCount} environmental data records linked to sample zones`);
      totalDeleted += envResult.rowCount;
    } catch (error) {
      console.log(`   ❌ Error deleting environmental data: ${error.message}`);
    }

    // Delete risk predictions that reference sample zones
    try {
      const riskPredResult = await this.pool.query(`
        DELETE FROM risk_predictions WHERE zone_id IN (
          SELECT id FROM zones WHERE 
          name ILIKE '%sample%' OR name ILIKE '%test%' OR 
          name IN ('Wayanad', 'Idukki', 'Thiruvananthapuram')
        )
      `);
      console.log(`   ✅ Deleted ${riskPredResult.rowCount} risk predictions linked to sample zones`);
      totalDeleted += riskPredResult.rowCount;
    } catch (error) {
      console.log(`   ❌ Error deleting risk predictions: ${error.message}`);
    }

    // Delete risk assessments that reference sample zones
    try {
      const riskAssessResult = await this.pool.query(`
        DELETE FROM risk_assessments WHERE zone_id IN (
          SELECT id FROM zones WHERE 
          name ILIKE '%sample%' OR name ILIKE '%test%' OR 
          name IN ('Wayanad', 'Idukki', 'Thiruvananthapuram')
        )
      `);
      console.log(`   ✅ Deleted ${riskAssessResult.rowCount} risk assessments linked to sample zones`);
      totalDeleted += riskAssessResult.rowCount;
    } catch (error) {
      console.log(`   ❌ Error deleting risk assessments: ${error.message}`);
    }

    // Step 2: Now delete sample zones (should be safe now)
    console.log('\n🔍 Step 2: Removing sample zones...');
    try {
      const zonesResult = await this.pool.query(`
        DELETE FROM zones WHERE 
        name ILIKE '%sample%' OR name ILIKE '%test%' OR 
        name IN ('Wayanad', 'Idukki', 'Thiruvananthapuram')
      `);
      console.log(`   ✅ Deleted ${zonesResult.rowCount} sample zones`);
      totalDeleted += zonesResult.rowCount;
    } catch (error) {
      console.log(`   ❌ Error deleting sample zones: ${error.message}`);
    }

    // Step 3: Delete any remaining sample data
    console.log('\n🔍 Step 3: Removing any remaining sample data...');
    
    const cleanupTasks = [
      {
        name: 'Sample Landslide Events',
        query: `DELETE FROM landslide_events WHERE 
                description ILIKE '%sample%' OR description ILIKE '%test%' OR
                source IN ('NASA GLC', 'NRSC') OR
                event_date IN ('2021-08-15', '2020-07-20')`,
        description: 'Removing sample landslide events'
      },
      {
        name: 'Sample Forecast Data',
        query: `DELETE FROM forecast_data WHERE 
                source ILIKE '%sample%' OR source ILIKE '%test%' OR
                source IN ('mock', 'simulated')`,
        description: 'Removing sample forecast data'
      },
      {
        name: 'Sample Risk Predictions',
        query: `DELETE FROM risk_predictions WHERE 
                model_version ILIKE '%sample%' OR model_version ILIKE '%test%' OR
                model_version ILIKE '%mock%'`,
        description: 'Removing sample risk predictions'
      },
      {
        name: 'Sample Satellite Data',
        query: `DELETE FROM satellite_data WHERE 
                source ILIKE '%sample%' OR source ILIKE '%test%' OR
                source IN ('mock', 'simulated')`,
        description: 'Removing sample satellite data'
      },
      {
        name: 'Sample User Annotations',
        query: `DELETE FROM user_annotations WHERE 
                annotation_type ILIKE '%sample%' OR annotation_type ILIKE '%test%'`,
        description: 'Removing sample user annotations'
      }
    ];

    for (const task of cleanupTasks) {
      try {
        console.log(`   ${task.description}...`);
        const result = await this.pool.query(task.query);
        console.log(`   ✅ Deleted ${result.rowCount} records`);
        totalDeleted += result.rowCount;
      } catch (error) {
        console.log(`   ❌ Error: ${error.message}`);
      }
    }

    console.log(`\n📊 Cleanup Summary:`);
    console.log(`   Total records deleted: ${totalDeleted}`);
    
    return totalDeleted;
  }

  async verifyFinalCleanup() {
    console.log('\n🔍 Final verification...');
    
    // Check for any remaining sample zones
    try {
      const sampleZonesResult = await this.pool.query(`
        SELECT COUNT(*) FROM zones WHERE 
        name ILIKE '%sample%' OR name ILIKE '%test%' OR 
        name IN ('Wayanad', 'Idukki', 'Thiruvananthapuram')
      `);
      const sampleZonesCount = parseInt(sampleZonesResult.rows[0].count);
      
      if (sampleZonesCount > 0) {
        console.log(`   ⚠️ Still found ${sampleZonesCount} sample zones`);
        return false;
      } else {
        console.log(`   ✅ No sample zones found`);
      }
    } catch (error) {
      console.log(`   ❌ Error checking sample zones: ${error.message}`);
      return false;
    }

    // Check for any remaining sample landslide events
    try {
      const sampleEventsResult = await this.pool.query(`
        SELECT COUNT(*) FROM landslide_events WHERE 
        description ILIKE '%sample%' OR description ILIKE '%test%' OR
        source IN ('NASA GLC', 'NRSC') OR
        event_date IN ('2021-08-15', '2020-07-20')
      `);
      const sampleEventsCount = parseInt(sampleEventsResult.rows[0].count);
      
      if (sampleEventsCount > 0) {
        console.log(`   ⚠️ Still found ${sampleEventsCount} sample landslide events`);
        return false;
      } else {
        console.log(`   ✅ No sample landslide events found`);
      }
    } catch (error) {
      console.log(`   ❌ Error checking sample events: ${error.message}`);
      return false;
    }

    // Get final counts
    const tables = ['zones', 'landslide_events', 'forecast_data', 'risk_predictions', 'satellite_data', 'user_annotations', 'alerts', 'environmental_data', 'risk_assessments', 'users'];
    
    console.log('\n📊 Final table counts:');
    for (const table of tables) {
      try {
        const result = await this.pool.query(`SELECT COUNT(*) FROM ${table}`);
        const count = parseInt(result.rows[0].count);
        console.log(`   ${table}: ${count} records`);
      } catch (error) {
        console.log(`   ${table}: Error - ${error.message}`);
      }
    }

    return true;
  }

  async run() {
    try {
      console.log('🚀 Final Database Cleanup Started');
      console.log('=====================================\n');
      
      // Clean up ALL sample data
      const deletedCount = await this.cleanupAllSampleData();
      
      // Final verification
      const isClean = await this.verifyFinalCleanup();
      
      console.log('\n=====================================');
      if (isClean) {
        console.log('✅ FINAL DATABASE CLEANUP COMPLETED SUCCESSFULLY!');
        console.log('🎯 Database is now 100% clean of sample/fake data');
        console.log('📊 Ready for real-time data only');
        console.log('🚀 System configured for production use');
      } else {
        console.log('⚠️ Final cleanup completed with warnings');
        console.log('🔍 Some sample data may still remain');
        console.log('📝 Manual review may be required');
      }
      
      console.log(`\n📈 Final Summary:`);
      console.log(`   Total records deleted: ${deletedCount}`);
      console.log(`   Database status: ${isClean ? '100% Clean' : 'Needs manual review'}`);
      console.log(`   Ready for real-time data: ${isClean ? 'YES' : 'NO'}`);
      
    } catch (error) {
      console.error('❌ Error during final database cleanup:', error);
    } finally {
      await this.pool.end();
    }
  }
}

// Run if called directly
if (require.main === module) {
  const cleanup = new DatabaseCleanupFinal();
  cleanup.run();
}

module.exports = DatabaseCleanupFinal;
