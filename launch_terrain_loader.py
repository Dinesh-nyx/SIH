#!/usr/bin/env python3
"""
🗂️ Terrain Mesh Loader Launcher
Loads JSON terrain data and creates 3D meshes in CesiumJS
"""

import webbrowser
import time
import os
import sys

def launch_terrain_loader():
    """Launch the terrain mesh loader in browser"""
    
    print("🗂️ TERRAIN MESH LOADER LAUNCHER")
    print("=" * 40)
    
    # Check if JSON file exists
    json_file = "terrain_data_0_2025-09-28.json"
    if not os.path.exists(json_file):
        print(f"❌ Error: {json_file} not found!")
        print("💡 Make sure you have exported terrain data from the AR viewer first.")
        return False
    
    print(f"✅ Found terrain data: {json_file}")
    
    # Launch browser
    url = "http://localhost:3000/terrain-mesh-loader"
    print(f"🌐 Opening terrain mesh loader...")
    print(f"🔗 URL: {url}")
    
    try:
        webbrowser.open(url)
        print("✅ Terrain mesh loader opened in browser")
        print()
        print("🎮 INSTRUCTIONS:")
        print("1. Click '📊 Load Terrain Data' to load your JSON file")
        print("2. Click '🌱 Show Stable Terrain' to see stable terrain mesh")
        print("3. Click '🔥 Show Damaged Terrain' to see damaged terrain mesh")
        print("4. Click '👁️ Show Both Terrains' for side-by-side comparison")
        print("5. Click '🔲 Toggle Wireframe' for scientific wireframe view")
        print("6. Click '💾 Export Mesh' to save processed mesh data")
        print()
        print("🎯 FEATURES:")
        print("• Manual 3D mesh construction from JSON data")
        print("• Real terrain visualization on satellite imagery")
        print("• Interactive wireframe mode")
        print("• Export processed mesh data")
        print("• Before/after terrain comparison")
        
        return True
        
    except Exception as e:
        print(f"❌ Error opening browser: {e}")
        return False

if __name__ == "__main__":
    success = launch_terrain_loader()
    if success:
        print("\n🎉 Terrain mesh loader launched successfully!")
    else:
        print("\n❌ Failed to launch terrain mesh loader")
        sys.exit(1)

