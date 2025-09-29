#!/usr/bin/env python3
"""
Google Earth Engine Authentication Setup Script
This script helps set up Earth Engine authentication for the ML system
"""

import os
import json
import subprocess
import sys
from pathlib import Path

def check_earthengine_installed():
    """Check if Earth Engine API is installed"""
    try:
        import ee
        print("✅ Earth Engine API is installed")
        return True
    except ImportError:
        print("❌ Earth Engine API is not installed")
        return False

def install_earthengine():
    """Install Earth Engine API"""
    print("📦 Installing Earth Engine API...")
    try:
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', 'earthengine-api'])
        print("✅ Earth Engine API installed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install Earth Engine API: {e}")
        return False

def setup_default_auth():
    """Set up default authentication"""
    print("🔐 Setting up default Earth Engine authentication...")
    try:
        import ee
        ee.Initialize()
        print("✅ Default authentication successful")
        return True
    except Exception as e:
        print(f"❌ Default authentication failed: {e}")
        return False

def setup_service_account_auth(credentials_path):
    """Set up service account authentication"""
    print(f"🔐 Setting up service account authentication with {credentials_path}...")
    try:
        import ee
        credentials = ee.ServiceAccountCredentials(None, credentials_path)
        ee.Initialize(credentials)
        print("✅ Service account authentication successful")
        return True
    except Exception as e:
        print(f"❌ Service account authentication failed: {e}")
        return False

def create_sample_credentials():
    """Create sample credentials file"""
    print("📝 Creating sample credentials file...")
    
    sample_credentials = {
        "type": "service_account",
        "project_id": "your-project-id",
        "private_key_id": "your-private-key-id",
        "private_key": "-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n",
        "client_email": "your-service-account@your-project.iam.gserviceaccount.com",
        "client_id": "your-client-id",
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token",
        "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
        "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/your-service-account%40your-project.iam.gserviceaccount.com"
    }
    
    credentials_path = "ee-credentials-sample.json"
    with open(credentials_path, 'w') as f:
        json.dump(sample_credentials, f, indent=2)
    
    print(f"✅ Sample credentials created: {credentials_path}")
    print("📋 Instructions:")
    print("1. Replace the sample values with your actual service account credentials")
    print("2. Rename the file to ee-credentials.json")
    print("3. Set EE_PROJECT_ID in your .env file")
    
    return credentials_path

def test_earth_engine():
    """Test Earth Engine functionality"""
    print("🧪 Testing Earth Engine functionality...")
    try:
        import ee
        
        # Test basic functionality
        point = ee.Geometry.Point([76.9, 9.8])
        print(f"✅ Created point: {point.getInfo()}")
        
        # Test image collection access
        s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
        print(f"✅ Accessed Sentinel-2 collection: {s2.size().getInfo()} images")
        
        # Test SRTM access
        srtm = ee.Image('USGS/SRTMGL1_003')
        print(f"✅ Accessed SRTM elevation data")
        
        print("✅ Earth Engine test successful!")
        return True
        
    except Exception as e:
        print(f"❌ Earth Engine test failed: {e}")
        return False

def main():
    print("🌍 Google Earth Engine Authentication Setup")
    print("=" * 50)
    
    # Check if Earth Engine is installed
    if not check_earthengine_installed():
        if not install_earthengine():
            print("❌ Cannot proceed without Earth Engine API")
            return False
    
    # Try default authentication first
    if setup_default_auth():
        print("✅ Using default authentication")
        if test_earth_engine():
            print("🎉 Earth Engine is ready to use!")
            return True
    
    # Try service account authentication
    credentials_path = "ee-credentials.json"
    if os.path.exists(credentials_path):
        if setup_service_account_auth(credentials_path):
            print("✅ Using service account authentication")
            if test_earth_engine():
                print("🎉 Earth Engine is ready to use!")
                return True
    
    # Create sample credentials if none exist
    print("⚠️  No valid authentication found")
    create_sample_credentials()
    
    print("\n📋 Next steps:")
    print("1. Go to https://earthengine.google.com/")
    print("2. Sign in with your Google account")
    print("3. Enable Earth Engine API")
    print("4. Create a service account in Google Cloud Console")
    print("5. Download credentials and save as ee-credentials.json")
    print("6. Set EE_PROJECT_ID in your .env file")
    print("7. Run this script again")
    
    return False

if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)
