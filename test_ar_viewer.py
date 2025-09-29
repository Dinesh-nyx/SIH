#!/usr/bin/env python3
"""
Test AR Viewer - Quick test to verify AR functionality
"""

import webbrowser
import time
import requests
import json

def test_server():
    """Test if server is running"""
    try:
        response = requests.get("http://localhost:3000", timeout=5)
        if response.status_code == 200:
            print("✅ Server is running")
            return True
        else:
            print(f"⚠️  Server responded with status: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Server not running: {e}")
        return False

def test_ar_viewer():
    """Test AR viewer page"""
    try:
        response = requests.get("http://localhost:3000/enhanced-ml-3d", timeout=10)
        if response.status_code == 200:
            print("✅ AR Viewer page accessible")
            return True
        else:
            print(f"❌ AR Viewer page error: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ AR Viewer page error: {e}")
        return False

def test_ar_data():
    """Test AR data availability"""
    try:
        # Check if AR data files exist
        import os
        ar_dir = "data/ar_view"
        if os.path.exists(ar_dir):
            ar_files = [f for f in os.listdir(ar_dir) if f.startswith("ar_view_")]
            if ar_files:
                latest_file = sorted(ar_files)[-1]
                print(f"✅ AR data found: {latest_file}")
                
                # Read AR data
                with open(os.path.join(ar_dir, latest_file), 'r') as f:
                    ar_data = json.load(f)
                
                print(f"📊 Total Scenarios: {ar_data.get('total_scenarios', 0)}")
                print(f"🔴 High Risk: {ar_data.get('high_risk_scenarios', 0)}")
                print(f"🟡 Moderate Risk: {ar_data.get('moderate_risk_scenarios', 0)}")
                return True
            else:
                print("❌ No AR scenario files found")
                return False
        else:
            print("❌ AR data directory not found")
            return False
    except Exception as e:
        print(f"❌ Error checking AR data: {e}")
        return False

def open_ar_viewer():
    """Open AR viewer in browser"""
    try:
        webbrowser.open("http://localhost:3000/enhanced-ml-3d")
        print("🌐 AR Viewer opened in browser")
        return True
    except Exception as e:
        print(f"❌ Error opening browser: {e}")
        return False

def main():
    """Main test function"""
    print("🥽 AR VIEWER TEST")
    print("=" * 40)
    
    # Test server
    if not test_server():
        print("\n❌ Server not running. Please start with: npm start")
        return
    
    # Test AR viewer page
    if not test_ar_viewer():
        print("\n❌ AR Viewer page not accessible")
        return
    
    # Test AR data
    if not test_ar_data():
        print("\n❌ AR data not available")
        return
    
    # Open AR viewer
    if open_ar_viewer():
        print("\n✅ AR Viewer test completed successfully!")
        print("\n🎮 INSTRUCTIONS:")
        print("1. Click 'Load Terrain Data' button")
        print("2. Click 'Before Landslide' to see stable terrain")
        print("3. Click 'After Landslide' to see damaged terrain")
        print("4. Click 'Split View' for side-by-side comparison")
        print("5. Click 'Export Image' to save current view")
        print("6. Click 'Export Comparison' for before/after image")
    else:
        print("\n❌ Failed to open AR viewer")

if __name__ == "__main__":
    main()

