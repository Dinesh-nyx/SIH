#!/usr/bin/env node
/**
 * test_database_connection.js
 * Test PostgreSQL database connection and setup
 * Usage: node scripts/test_database_connection.js
 */

const { Pool } = require('pg');
require('dotenv').config();

class DatabaseConnectionTest {
    constructor() {
        this.pool = new Pool({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            database: 'postgres', // Connect to default database first
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'password'
        });
    }

    async testConnection() {
        console.log('🔍 Testing PostgreSQL connection...');
        console.log(`Host: ${process.env.DB_HOST || 'localhost'}`);
        console.log(`Port: ${process.env.DB_PORT || 5432}`);
        console.log(`User: ${process.env.DB_USER || 'postgres'}`);
        console.log(`Password: ${process.env.DB_PASSWORD ? '***' : 'NOT SET'}`);
        console.log('');

        try {
            const client = await this.pool.connect();
            const result = await client.query('SELECT NOW() as current_time, version() as postgres_version');
            
            console.log('✅ Database connection successful!');
            console.log(`📅 Current time: ${result.rows[0].current_time}`);
            console.log(`🐘 PostgreSQL version: ${result.rows[0].postgres_version}`);
            
            client.release();
            return true;
        } catch (error) {
            console.log('❌ Database connection failed!');
            console.log(`Error: ${error.message}`);
            console.log('');
            console.log('🔧 Troubleshooting steps:');
            console.log('1. Check if PostgreSQL is running');
            console.log('2. Verify credentials in .env file');
            console.log('3. Try connecting manually: psql -U postgres');
            console.log('4. Check PostgreSQL service status');
            return false;
        }
    }

    async testDatabaseExists() {
        console.log('🔍 Checking if kerala_landslide_db exists...');
        
        try {
            const client = await this.pool.connect();
            const result = await client.query(
                'SELECT 1 FROM pg_database WHERE datname = $1',
                [process.env.DB_NAME || 'kerala_landslide_db']
            );
            
            if (result.rows.length > 0) {
                console.log('✅ Database kerala_landslide_db exists');
                client.release();
                return true;
            } else {
                console.log('⚠️ Database kerala_landslide_db does not exist');
                console.log('Run: npm run setup-db to create it');
                client.release();
                return false;
            }
        } catch (error) {
            console.log('❌ Error checking database:', error.message);
            return false;
        }
    }

    async testTablesExist() {
        const dbName = process.env.DB_NAME || 'kerala_landslide_db';
        console.log(`🔍 Checking tables in ${dbName}...`);
        
        // Create new pool for the specific database
        const dbPool = new Pool({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            database: dbName,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'password'
        });

        try {
            const client = await dbPool.connect();
            const result = await client.query(`
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                ORDER BY table_name
            `);
            
            if (result.rows.length > 0) {
                console.log('✅ Tables found:');
                result.rows.forEach(row => {
                    console.log(`   - ${row.table_name}`);
                });
                client.release();
                await dbPool.end();
                return true;
            } else {
                console.log('⚠️ No tables found in database');
                console.log('Run: npm run setup-db to create tables');
                client.release();
                await dbPool.end();
                return false;
            }
        } catch (error) {
            console.log('❌ Error checking tables:', error.message);
            await dbPool.end();
            return false;
        }
    }

    async testPostGIS() {
        const dbName = process.env.DB_NAME || 'kerala_landslide_db';
        console.log(`🔍 Checking PostGIS extension in ${dbName}...`);
        
        const dbPool = new Pool({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 5432,
            database: dbName,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'password'
        });

        try {
            const client = await dbPool.connect();
            const result = await client.query(`
                SELECT extname, extversion 
                FROM pg_extension 
                WHERE extname = 'postgis'
            `);
            
            if (result.rows.length > 0) {
                console.log(`✅ PostGIS extension found: version ${result.rows[0].extversion}`);
                client.release();
                await dbPool.end();
                return true;
            } else {
                console.log('⚠️ PostGIS extension not found');
                console.log('Install PostGIS: sudo apt-get install postgis (Linux)');
                console.log('Or run: npm run setup-db');
                client.release();
                await dbPool.end();
                return false;
            }
        } catch (error) {
            console.log('❌ Error checking PostGIS:', error.message);
            await dbPool.end();
            return false;
        }
    }

    async runAllTests() {
        console.log('🌧️ Kerala Landslide Risk - Database Connection Test');
        console.log('=' * 60);
        console.log('');

        const results = {
            connection: false,
            database: false,
            tables: false,
            postgis: false
        };

        // Test 1: Basic connection
        results.connection = await this.testConnection();
        console.log('');

        if (!results.connection) {
            console.log('❌ Cannot proceed with other tests - connection failed');
            await this.pool.end();
            return results;
        }

        // Test 2: Database exists
        results.database = await this.testDatabaseExists();
        console.log('');

        if (!results.database) {
            console.log('⚠️ Database does not exist - run setup to create it');
            await this.pool.end();
            return results;
        }

        // Test 3: Tables exist
        results.tables = await this.testTablesExist();
        console.log('');

        // Test 4: PostGIS extension
        results.postgis = await this.testPostGIS();
        console.log('');

        await this.pool.end();
        return results;
    }

    printSummary(results) {
        console.log('📊 Test Summary:');
        console.log('=' * 30);
        console.log(`Database Connection: ${results.connection ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Database Exists: ${results.database ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`Tables Created: ${results.tables ? '✅ PASS' : '❌ FAIL'}`);
        console.log(`PostGIS Extension: ${results.postgis ? '✅ PASS' : '❌ FAIL'}`);
        console.log('');

        if (results.connection && results.database && results.tables && results.postgis) {
            console.log('🎉 All tests passed! Database is ready to use.');
            console.log('Next steps:');
            console.log('1. Start the server: npm start');
            console.log('2. Test API endpoints: curl http://localhost:3000/api/health');
        } else {
            console.log('🔧 Issues found. Please fix the following:');
            if (!results.connection) {
                console.log('- Fix database connection (check .env file)');
            }
            if (!results.database) {
                console.log('- Run: npm run setup-db');
            }
            if (!results.tables) {
                console.log('- Run: npm run setup-db');
            }
            if (!results.postgis) {
                console.log('- Install PostGIS extension');
            }
        }
    }
}

// Run tests if called directly
if (require.main === module) {
    const tester = new DatabaseConnectionTest();
    tester.runAllTests()
        .then(results => {
            tester.printSummary(results);
            process.exit(results.connection ? 0 : 1);
        })
        .catch(error => {
            console.error('❌ Test failed:', error);
            process.exit(1);
        });
}

module.exports = DatabaseConnectionTest;
