# 🚀 Real-Time Data Setup Guide

## ✅ **Sample Data Removed**

All sample data has been successfully removed from the system. The following directories and files have been cleaned:

- `data/sample/` - All sample TIF files removed
- `data/3d/` - All sample 3D models removed  
- `data/ar_view/` - All sample AR view files removed
- `data/pixel_overlay/` - All sample pixel overlay files removed
- `data/risk_maps/` - All sample risk map files removed
- `scripts/data/` - All sample data scripts removed
- Sample CSV files and images removed
- Sample data insertion removed from database setup

## 🔧 **Required Real-Time Data Sources**

### **1. Google Earth Engine API**
```bash
# Install Google Earth Engine Python API
pip install earthengine-api

# Authenticate with Google Earth Engine
earthengine authenticate
```

**Configuration needed:**
- Service account credentials
- Earth Engine API access
- Billing account setup (if using commercial features)

### **2. Weather API Integration**
Choose one or more weather data providers:

#### **OpenWeatherMap**
```bash
# Get API key from: https://openweathermap.org/api
export OPENWEATHER_API_KEY="your_api_key_here"
```

#### **WeatherAPI**
```bash
# Get API key from: https://www.weatherapi.com/
export WEATHER_API_KEY="your_api_key_here"
```

### **3. Database Configuration**
```bash
# Set up PostgreSQL database
export DB_HOST="localhost"
export DB_PORT="5432"
export DB_NAME="kerala_landslide_db"
export DB_USER="postgres"
export DB_PASSWORD="your_password"
```

## 🚀 **Quick Start with Real-Time Data**

### **Step 1: Install Dependencies**
```bash
pip install -r requirements.txt
pip install earthengine-api
```

### **Step 2: Configure Environment**
```bash
cp env.example .env
# Edit .env with your API keys and database credentials
```

### **Step 3: Set Up Database**
```bash
node scripts/setup_database_simple.js
```

### **Step 4: Configure Google Earth Engine**
```bash
earthengine authenticate
# Follow the authentication process
```

### **Step 5: Run Real-Time Analysis**
```bash
python scripts/complete_workflow.py
```

## 📊 **Real-Time Data Flow**

1. **Satellite Data**: Google Earth Engine → NDVI, NDWI, BSI, Elevation, Slope
2. **Weather Data**: Weather APIs → Current conditions, forecasts, precipitation
3. **Risk Calculation**: Real-time satellite + weather data → Risk assessment
4. **Visualization**: Live risk maps with current data
5. **Database Storage**: All real-time data stored in PostgreSQL

## ⚠️ **Important Notes**

- **No Sample Data**: System will fail if sample data is requested
- **API Keys Required**: All external APIs require valid keys
- **Internet Connection**: Real-time data requires stable internet
- **Rate Limits**: Be aware of API rate limits for weather services
- **Costs**: Some APIs may have usage costs

## 🔍 **Troubleshooting**

### **Google Earth Engine Issues**
```bash
# Check authentication
earthengine authenticate --list

# Test connection
python -c "import ee; ee.Initialize(); print('GEE connected')"
```

### **Weather API Issues**
```bash
# Test API key
curl "https://api.openweathermap.org/data/2.5/weather?q=Kozhikode&appid=YOUR_API_KEY"
```

### **Database Issues**
```bash
# Test database connection
node scripts/test_database_connection.js
```

## 📈 **Performance Optimization**

- **Caching**: Real-time data is cached for 30 minutes
- **Update Interval**: Data updates every 15 minutes
- **Retry Logic**: 3 retries with 30-second timeout
- **Error Handling**: Graceful fallbacks for API failures

## 🎯 **Next Steps**

1. Set up Google Earth Engine authentication
2. Configure weather API keys
3. Test real-time data connections
4. Run complete workflow with live data
5. Monitor system performance and costs

---

**System Status**: ✅ Sample data removed, ready for real-time data integration
