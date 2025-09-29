#!/usr/bin/env python3
"""
AR Viewer Launcher - Opens the dedicated AR viewer page
"""

import webbrowser
import time
import requests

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

def open_ar_viewer():
    """Open dedicated AR viewer"""
    try:
        webbrowser.open("http://localhost:3000/ar-viewer")
        print("🥽 AR Viewer opened in browser")
        return True
    except Exception as e:
        print(f"❌ Error opening browser: {e}")
        return False

def main():
    """Main launcher function"""
    print("🥽 AR VIEWER LAUNCHER")
    print("=" * 40)
    
    # Test server
    if not test_server():
        print("\n❌ Server not running. Please start with: npm start")
        return
    
    # Open AR viewer
    if open_ar_viewer():
        print("\n✅ AR Viewer launched successfully!")
        print("\n🎮 INSTRUCTIONS:")
        print("1. Click '📊 Load AR Data' to load scenarios")
        print("2. Click '🌱 Before Landslide' to see stable terrain")
        print("3. Click '🔥 After Landslide' to see damaged terrain")
        print("4. Click '👁️ Split View' for side-by-side comparison")
        print("5. Click '🎬 Animate' for smooth transitions")
        print("6. Click '📸 Export Image' to save current view")
        print("7. Click '📊 Export Comparison' for before/after image")
        print("\n🎯 FEATURES:")
        print("• Interactive 3D terrain visualization")
        print("• Before/after landslide scenarios")
        print("• Split view comparison")
        print("• Smooth animations")
        print("• Export capabilities")
        print("• Real-time AR data integration")
    else:
        print("\n❌ Failed to open AR viewer")

if __name__ == "__main__":
    main()

