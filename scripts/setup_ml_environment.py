#!/usr/bin/env python3
"""
Setup script for Machine Learning environment
Installs required packages and sets up Earth Engine authentication
"""

import subprocess
import sys
import os
import json
from pathlib import Path

def install_package(package):
    """Install a Python package using pip"""
    try:
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', package])
        print(f"✅ Installed {package}")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install {package}: {e}")
        return False

def check_package(package):
    """Check if a package is already installed"""
    try:
        __import__(package)
        print(f"✅ {package} is already installed")
        return True
    except ImportError:
        print(f"⚠️  {package} is not installed")
        return False

def setup_ml_environment():
    """Set up the machine learning environment"""
    print("🤖 Setting up Machine Learning Environment for Kerala Landslide Risk Prediction")
    print("=" * 80)
    
    # Required packages for Earth Engine ML
    packages = [
        'earthengine-api',
        'numpy',
        'pandas',
        'scikit-learn',
        'rasterio',
        'geopandas',
        'matplotlib',
        'seaborn',
        'jupyter',
        'ipykernel'
    ]
    
    print("\n📦 Installing required packages...")
    failed_packages = []
    
    for package in packages:
        if not check_package(package.replace('-', '_')):
            if not install_package(package):
                failed_packages.append(package)
    
    if failed_packages:
        print(f"\n❌ Failed to install: {', '.join(failed_packages)}")
        print("Please install these packages manually:")
        for package in failed_packages:
            print(f"  pip install {package}")
    else:
        print("\n✅ All packages installed successfully!")
    
    # Create directories
    print("\n📁 Creating required directories...")
    directories = [
        'data/risk_maps',
        'data/satellite',
        'data/training',
        'data/models',
        'notebooks/ml'
    ]
    
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)
        print(f"✅ Created directory: {directory}")
    
    # Create environment configuration
    print("\n⚙️  Creating environment configuration...")
    
    env_config = {
        'ml_environment': {
            'python_version': sys.version,
            'packages': packages,
            'directories': directories,
            'setup_date': str(Path().cwd()),
            'status': 'ready'
        },
        'earth_engine': {
            'authentication_required': True,
            'setup_instructions': [
                '1. Go to https://earthengine.google.com/',
                '2. Sign in with your Google account',
                '3. Enable Earth Engine API',
                '4. Create a service account',
                '5. Download credentials JSON file',
                '6. Save as ee-credentials.json in project root',
                '7. Set EE_PROJECT_ID in .env file'
            ]
        }
    }
    
    config_path = 'ml_environment_config.json'
    with open(config_path, 'w') as f:
        json.dump(env_config, f, indent=2)
    
    print(f"✅ Configuration saved to {config_path}")
    
    # Create sample credentials template
    print("\n🔐 Creating credentials template...")
    
    credentials_template = {
        "type": "service_account",
        "project_id": "your-project-id",
        "private_key_id": "your-private-key-id",
        "private_key": "-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n",
        "client_email": "your-service-account@your-project.iam.gserviceaccount.com",
        "client_id": "your-client-id",
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token",
        "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
        "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/your-service-account%40your-project.iam.gserviceaccount.com"
    }
    
    template_path = 'ee-credentials-template.json'
    with open(template_path, 'w') as f:
        json.dump(credentials_template, f, indent=2)
    
    print(f"✅ Credentials template saved to {template_path}")
    print("\n📋 Next steps:")
    print("1. Replace the template values in ee-credentials-template.json with your actual credentials")
    print("2. Rename ee-credentials-template.json to ee-credentials.json")
    print("3. Set EE_PROJECT_ID in your .env file")
    print("4. Run: python scripts/earth_engine_python.py --year 2024")
    
    print("\n🎉 Machine Learning environment setup complete!")
    return True

if __name__ == '__main__':
    setup_ml_environment()
