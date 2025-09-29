#!/bin/bash

# Kerala Landslide Risk Prediction System - Setup Script
# This script sets up the complete system for landslide risk prediction

echo "🌧️ Kerala Landslide Risk Prediction System Setup"
echo "=================================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.8+ first."
    exit 1
fi

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL is not installed. Please install PostgreSQL 12+ with PostGIS first."
    echo "Ubuntu/Debian: sudo apt-get install postgresql postgresql-contrib postgis"
    echo "macOS: brew install postgresql postgis"
    exit 1
fi

echo "✅ Prerequisites check passed"

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
npm install

# Install Python dependencies
echo "🐍 Installing Python dependencies..."
pip3 install -r requirements.txt

# Create data directory
echo "📁 Creating data directory..."
mkdir -p data

# Copy environment file
if [ ! -f .env ]; then
    echo "⚙️ Setting up environment configuration..."
    cp env.example .env
    echo "📝 Please edit .env file with your database and API credentials"
fi

# Check if PostgreSQL is running
echo "🗄️ Checking PostgreSQL status..."
if ! pg_isready -q; then
    echo "❌ PostgreSQL is not running. Please start PostgreSQL first."
    echo "Ubuntu/Debian: sudo systemctl start postgresql"
    echo "macOS: brew services start postgresql"
    exit 1
fi

echo "✅ PostgreSQL is running"

# Setup database
echo "🗄️ Setting up database..."
npm run setup-db

if [ $? -eq 0 ]; then
    echo "✅ Database setup completed"
else
    echo "❌ Database setup failed. Please check your PostgreSQL configuration."
    exit 1
fi

# Create sample forecast data
echo "🌤️ Creating sample forecast data..."
node scripts/fetch_forecast.js

if [ $? -eq 0 ]; then
    echo "✅ Sample forecast data created"
else
    echo "⚠️ Forecast data creation failed (this is expected if Open-Meteo API is unavailable)"
fi

# Create GeoTIFF from sample data
echo "🗺️ Creating GeoTIFF files..."
python3 scripts/create_geotiff.py

if [ $? -eq 0 ]; then
    echo "✅ GeoTIFF files created"
else
    echo "⚠️ GeoTIFF creation failed (this is expected if no CSV data is available)"
fi

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "Next steps:"
echo "1. Edit .env file with your database credentials"
echo "2. Start the server: npm start"
echo "3. Open http://localhost:3000 in your browser"
echo "4. For Earth Engine integration, run: earthengine authenticate"
echo ""
echo "Available commands:"
echo "- npm start          : Start the web server"
echo "- npm run dev        : Start development server with auto-reload"
echo "- npm run fetch-forecast : Fetch weather forecasts"
echo "- npm run setup-db   : Setup database (run again if needed)"
echo ""
echo "📚 Documentation: See README.md for detailed usage instructions"
echo "🔗 API Documentation: http://localhost:3000/api/health"
