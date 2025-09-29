# 🚀 How to Run the Kerala Landslide Risk Prediction System

This guide will walk you through setting up and running the project step by step.

## 📋 Prerequisites

Before running the project, ensure you have:

- **Node.js 16+** and npm
- **Python 3.8+** with pip
- **PostgreSQL 12+** with PostGIS extension
- **Git** (for cloning the repository)

## 🏃‍♂️ Quick Start (Automated Setup)

### Windows Users:
```bash
# Run the automated setup script
scripts\setup.bat
```

### Linux/macOS Users:
```bash
# Make script executable and run
chmod +x scripts/setup.sh
./scripts/setup.sh
```

## 🔧 Manual Setup (Step by Step)

### 1. Install Prerequisites

#### Windows:
```bash
# Install Node.js from https://nodejs.org/
# Install Python from https://python.org/
# Install PostgreSQL from https://postgresql.org/
```

#### Ubuntu/Debian:
```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Python
sudo apt-get install python3 python3-pip

# Install PostgreSQL with PostGIS
sudo apt-get install postgresql postgresql-contrib postgis
```

#### macOS:
```bash
# Install using Homebrew
brew install node python postgresql postgis
```

### 2. Clone and Install Dependencies

```bash
# Clone the repository (if not already done)
git clone <your-repository-url>
cd sih

# Install Node.js dependencies
npm install

# Install Python dependencies
pip install -r requirements.txt
```

### 3. Set Up Environment Variables

```bash
# Copy the example environment file
cp env.example .env

# Edit .env with your configuration
# At minimum, configure your database settings:
```

**Required .env settings:**
```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=kerala_landslide_db
DB_USER=your_username
DB_PASSWORD=your_password

# Storage Configuration (FREE - no setup needed)
LOCAL_STORAGE_DIR=data/storage

# Server Configuration
PORT=3000
NODE_ENV=development
```

### 4. Set Up PostgreSQL Database

```bash
# Start PostgreSQL service
# Windows: Start PostgreSQL service from Services
# Linux: sudo systemctl start postgresql
# macOS: brew services start postgresql

# Create database and tables
npm run setup-db
```

### 5. Start the Application

```bash
# Start the web server
npm start
```

The server will start on `http://localhost:3000`

## 🌐 Accessing the Application

### Web Interface:
- **Main Dashboard**: http://localhost:3000
- **API Health Check**: http://localhost:3000/api/health

### API Endpoints:
- **Forecasts**: http://localhost:3000/api/forecast/
- **Zones**: http://localhost:3000/api/zones/
- **Risk Data**: http://localhost:3000/api/risk/
- **Data Export**: http://localhost:3000/api/data/

## 📊 Running Data Processing Scripts

### 1. Fetch Weather Forecasts
```bash
# Fetch forecasts for all Kerala zones
npm run fetch-forecast
# or
node scripts/fetch_forecast.js
```

### 2. Create GeoTIFF Files
```bash
# Convert CSV data to GeoTIFF format
python scripts/create_geotiff.py
```

### 3. Upload to Free Storage
```bash
# Upload to GitHub Releases (optional)
python scripts/upload_to_github.py
```

## 🔄 Development Mode

For development with auto-reload:
```bash
npm run dev
```

## 📁 Project Structure

```
sih/
├── scripts/           # Data processing scripts
│   ├── fetch_forecast.js      # Weather data fetching
│   ├── create_geotiff.py      # GeoTIFF generation
│   ├── upload_to_github.py    # GitHub storage
│   └── setup_database.js      # Database setup
├── routes/            # API route handlers
│   ├── forecast.js    # Weather forecast APIs
│   ├── zones.js       # Zone management APIs
│   ├── risk.js        # Risk prediction APIs
│   └── data.js        # Data export APIs
├── public/            # Frontend web interface
│   ├── index.html     # Main web page
│   └── app.js         # Frontend JavaScript
├── data/              # Generated data files
│   └── storage/       # Local storage (FREE)
├── server.js          # Main server file
├── package.json        # Node.js dependencies
├── requirements.txt   # Python dependencies
└── .env               # Environment configuration
```

## 🛠️ Available Commands

| Command | Description |
|---------|-------------|
| `npm start` | Start the web server |
| `npm run dev` | Start development server with auto-reload |
| `npm run fetch-forecast` | Fetch weather forecasts |
| `npm run setup-db` | Setup database tables |
| `python scripts/create_geotiff.py` | Create GeoTIFF files |
| `python scripts/upload_to_github.py` | Upload to GitHub Releases |

## 🔍 Troubleshooting

### Common Issues:

#### 1. Database Connection Error
```bash
# Check if PostgreSQL is running
# Windows: Check Services
# Linux: sudo systemctl status postgresql
# macOS: brew services list | grep postgresql

# Verify database credentials in .env
# Test connection:
psql -h localhost -U your_username -d kerala_landslide_db
```

#### 2. Python Dependencies Error
```bash
# Install missing dependencies
pip install --upgrade pip
pip install -r requirements.txt

# If rasterio fails on Windows:
pip install --find-links https://girder.github.io/large_image_wheels rasterio
```

#### 3. Node.js Dependencies Error
```bash
# Clear npm cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

#### 4. Port Already in Use
```bash
# Change port in .env file
PORT=3001

# Or kill process using port 3000
# Windows: netstat -ano | findstr :3000
# Linux/macOS: lsof -ti:3000 | xargs kill
```

### Environment-Specific Issues:

#### Windows:
- Ensure PostgreSQL service is running
- Use PowerShell or Command Prompt as Administrator
- Install Visual C++ Build Tools if Python packages fail

#### Linux:
- Install development headers: `sudo apt-get install python3-dev`
- Ensure PostgreSQL user has proper permissions
- Check firewall settings for port 3000

#### macOS:
- Install Xcode Command Line Tools: `xcode-select --install`
- Ensure Homebrew is up to date: `brew update`

## 📈 Performance Tips

1. **Database Optimization**:
   - Ensure PostgreSQL has adequate memory allocation
   - Use SSD storage for better I/O performance

2. **Memory Management**:
   - Monitor memory usage during GeoTIFF generation
   - Process data in smaller chunks for large datasets

3. **Network Optimization**:
   - Use local storage for development
   - Consider GitHub Releases for sharing data

## 🔐 Security Considerations

1. **Environment Variables**:
   - Never commit `.env` file to version control
   - Use strong passwords for database access

2. **API Keys**:
   - Store API keys securely in environment variables
   - Rotate keys regularly

3. **Database Security**:
   - Use non-default PostgreSQL ports
   - Implement proper user permissions

## 📞 Getting Help

If you encounter issues:

1. **Check the logs**: Look at console output for error messages
2. **Verify prerequisites**: Ensure all required software is installed
3. **Test components**: Run individual scripts to isolate issues
4. **Check documentation**: Review README.md and API documentation
5. **Environment check**: Verify `.env` configuration

## 🎯 Next Steps

After successful setup:

1. **Explore the Web Interface**: Visit http://localhost:3000
2. **Test API Endpoints**: Use the health check endpoint
3. **Run Data Processing**: Execute forecast fetching and GeoTIFF generation
4. **Customize Configuration**: Modify settings in `.env` file
5. **Add Sample Data**: Use the provided sample data or add your own

## 🚀 Production Deployment

For production deployment:

1. **Use Environment Variables**: Set `NODE_ENV=production`
2. **Configure Reverse Proxy**: Use Nginx or Apache
3. **Set Up SSL**: Configure HTTPS certificates
4. **Database Backup**: Implement regular backup strategy
5. **Monitoring**: Set up logging and monitoring tools

---

**🎉 You're all set! The Kerala Landslide Risk Prediction System is now running locally with FREE storage solutions!**
