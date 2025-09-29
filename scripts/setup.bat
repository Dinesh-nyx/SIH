@echo off
REM Kerala Landslide Risk Prediction System - Setup Script for Windows
REM This script sets up the complete system for landslide risk prediction

echo 🌧️ Kerala Landslide Risk Prediction System Setup
echo ==================================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 16+ first.
    pause
    exit /b 1
)

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python 3 is not installed. Please install Python 3.8+ first.
    pause
    exit /b 1
)

echo ✅ Prerequisites check passed

REM Install Node.js dependencies
echo 📦 Installing Node.js dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install Node.js dependencies
    pause
    exit /b 1
)

REM Install Python dependencies
echo 🐍 Installing Python dependencies...
call pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ❌ Failed to install Python dependencies
    pause
    exit /b 1
)

REM Create data directory
echo 📁 Creating data directory...
if not exist data mkdir data

REM Copy environment file
if not exist .env (
    echo ⚙️ Setting up environment configuration...
    copy env.example .env
    echo 📝 Please edit .env file with your database and API credentials
)

echo 🗄️ Database setup...
echo Please ensure PostgreSQL is installed and running before proceeding.
echo Press any key to continue with database setup...
pause >nul

REM Setup database
echo 🗄️ Setting up database...
call npm run setup-db
if %errorlevel% neq 0 (
    echo ❌ Database setup failed. Please check your PostgreSQL configuration.
    echo Make sure PostgreSQL is running and credentials in .env are correct.
    pause
    exit /b 1
)

echo ✅ Database setup completed

REM Create sample forecast data
echo 🌤️ Creating sample forecast data...
call node scripts/fetch_forecast.js
if %errorlevel% neq 0 (
    echo ⚠️ Forecast data creation failed (this is expected if Open-Meteo API is unavailable)
) else (
    echo ✅ Sample forecast data created
)

REM Create GeoTIFF from sample data
echo 🗺️ Creating GeoTIFF files...
call python scripts/create_geotiff.py
if %errorlevel% neq 0 (
    echo ⚠️ GeoTIFF creation failed (this is expected if no CSV data is available)
) else (
    echo ✅ GeoTIFF files created
)

echo.
echo 🎉 Setup completed successfully!
echo.
echo Next steps:
echo 1. Edit .env file with your database credentials
echo 2. Start the server: npm start
echo 3. Open http://localhost:3000 in your browser
echo 4. For Earth Engine integration, run: earthengine authenticate
echo.
echo Available commands:
echo - npm start          : Start the web server
echo - npm run dev        : Start development server with auto-reload
echo - npm run fetch-forecast : Fetch weather forecasts
echo - npm run setup-db   : Setup database (run again if needed)
echo.
echo 📚 Documentation: See README.md for detailed usage instructions
echo 🔗 API Documentation: http://localhost:3000/api/health
echo.
pause
