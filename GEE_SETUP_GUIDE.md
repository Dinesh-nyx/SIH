# 🌍 Google Earth Engine Setup Guide

## ✅ **Current Status**
- ✅ Earth Engine API installed
- ❌ Authentication required
- 🔧 Ready for setup

## 🚀 **Quick Setup (Recommended)**

### **Option 1: Interactive Authentication (Easiest)**
```bash
# Run the authentication command
earthengine authenticate

# Follow the prompts:
# 1. Open the provided URL in your browser
# 2. Sign in with your Google account
# 3. Copy the authorization code
# 4. Paste it back in the terminal
```

### **Option 2: Service Account (For Production)**
1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Create a new project** or select existing one
3. **Enable Earth Engine API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Earth Engine API"
   - Click "Enable"
4. **Create Service Account**:
   - Go to "IAM & Admin" > "Service Accounts"
   - Click "Create Service Account"
   - Name: `earth-engine-service`
   - Role: `Earth Engine User`
5. **Download Credentials**:
   - Click on the service account
   - Go to "Keys" tab
   - Click "Add Key" > "Create new key"
   - Choose "JSON" format
   - Download and save as `ee-credentials.json`
6. **Update Environment**:
   ```bash
   # Add to your .env file
   EE_PROJECT_ID=your-project-id
   GOOGLE_APPLICATION_CREDENTIALS=ee-credentials.json
   ```

## 🧪 **Test Setup**
```bash
# Test the authentication
python scripts/setup_earth_engine_auth.py

# If successful, test the complete workflow
python scripts/complete_workflow.py
```

## 🔧 **Troubleshooting**

### **Common Issues:**

1. **"Please authorize access"**
   ```bash
   earthengine authenticate
   ```

2. **"Project not found"**
   - Check your project ID in `.env` file
   - Ensure Earth Engine API is enabled

3. **"Service account not found"**
   - Verify credentials file path
   - Check service account permissions

4. **"Quota exceeded"**
   - Earth Engine has usage limits
   - Consider upgrading to paid plan

### **Alternative: Use Fallback System**
If you can't set up GEE immediately, the system has a fallback mode that uses:
- OpenWeatherMap API for weather data
- Static elevation data
- Simplified risk calculations

## 📊 **What GEE Provides**
- **Real-time satellite imagery** (Sentinel-2, Landsat)
- **Elevation data** (SRTM)
- **Vegetation indices** (NDVI, NDWI, BSI)
- **Terrain analysis** (slope, aspect)
- **Land cover classification**

## 🎯 **Next Steps**
1. Choose authentication method (interactive recommended)
2. Run `earthengine authenticate`
3. Test with `python scripts/setup_earth_engine_auth.py`
4. Run complete workflow: `python scripts/complete_workflow.py`

---

**Need Help?** Check the [Earth Engine Documentation](https://developers.google.com/earth-engine/guides/getstarted)
