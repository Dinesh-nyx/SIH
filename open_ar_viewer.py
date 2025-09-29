#!/usr/bin/env python3
"""
AR Viewer Launcher - Opens the 3D AR viewer in your default browser
"""

import webbrowser
import time
import os
import json
from datetime import datetime

def check_ar_data():
    """Check if AR data exists"""
    ar_dir = "data/ar_view"
    if not os.path.exists(ar_dir):
        print("❌ AR data directory not found!")
        return False
    
    # Find latest AR file
    ar_files = [f for f in os.listdir(ar_dir) if f.startswith("ar_view_")]
    if not ar_files:
        print("❌ No AR scenario files found!")
        return False
    
    # Get latest file
    latest_file = sorted(ar_files)[-1]
    latest_path = os.path.join(ar_dir, latest_file)
    
    try:
        with open(latest_path, 'r') as f:
            ar_data = json.load(f)
        
        print(f"✅ Found AR data: {latest_file}")
        print(f"📊 Total Scenarios: {ar_data.get('total_scenarios', 0)}")
        print(f"🔴 High Risk: {ar_data.get('high_risk_scenarios', 0)}")
        print(f"🟡 Moderate Risk: {ar_data.get('moderate_risk_scenarios', 0)}")
        print(f"📅 Generated: {ar_data.get('generated_at', 'Unknown')}")
        
        return True
    except Exception as e:
        print(f"❌ Error reading AR data: {e}")
        return False

def open_ar_viewer():
    """Open the AR viewer in browser"""
    print("🚀 Opening AR Landslide Viewer...")
    
    # Check if server is running
    try:
        import requests
        response = requests.get("http://localhost:3000", timeout=5)
        if response.status_code == 200:
            print("✅ Server is running")
        else:
            print("⚠️  Server responded with status:", response.status_code)
    except:
        print("❌ Server not running! Please start with: npm start")
        return False
    
    # Open the 3D viewer
    viewer_url = "http://localhost:3000/enhanced-ml-3d"
    print(f"🌐 Opening: {viewer_url}")
    
    try:
        webbrowser.open(viewer_url)
        print("✅ AR Viewer opened in browser!")
        return True
    except Exception as e:
        print(f"❌ Error opening browser: {e}")
        return False

def show_ar_instructions():
    """Show instructions for using AR viewer"""
    print("\n" + "="*60)
    print("🥽 AR LANDSLIDE VISUALIZATION INSTRUCTIONS")
    print("="*60)
    print()
    print("1. 🎮 CONTROLS TO USE:")
    print("   • Click 'Load Terrain Data' (loads satellite data)")
    print("   • Click 'Before Landslide' (green stable terrain)")
    print("   • Click 'After Landslide' (red damaged terrain)")
    print("   • Click 'Split View' (side-by-side comparison)")
    print("   • Click 'Animate' (smooth transition)")
    print()
    print("2. 🖱️  MOUSE CONTROLS:")
    print("   • Left click + drag: Rotate view")
    print("   • Right click + drag: Pan view")
    print("   • Scroll wheel: Zoom in/out")
    print()
    print("3. 📊 CURRENT AR SCENARIOS:")
    print("   • Zone: Kozhikode Zone 1")
    print("   • Location: 11.2588°N, 75.7804°E")
    print("   • Risk Level: Moderate (52% probability)")
    print("   • Before: Stable terrain, intact vegetation")
    print("   • After: Unstable terrain, damaged vegetation")
    print()
    print("4. 💾 EXPORT OPTIONS:")
    print("   • Export Image: Save current view")
    print("   • Export Comparison: Save before/after side-by-side")
    print()
    print("="*60)

def main():
    """Main function"""
    print("🥽 AR Landslide Risk Visualization System")
    print("="*50)
    print()
    
    # Check AR data
    if not check_ar_data():
        print("\n❌ AR data not found. Please run the complete workflow first.")
        return
    
    print()
    
    # Open AR viewer
    if open_ar_viewer():
        print()
        show_ar_instructions()
    else:
        print("\n❌ Failed to open AR viewer")
        print("Please ensure the server is running: npm start")

if __name__ == "__main__":
    main()

