#!/usr/bin/env python3
"""
Test script for Enhanced ML Landslide Prediction System
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from enhanced_ml_predictor import EnhancedLandslidePredictor

def test_enhanced_ml():
    print("🧪 Testing Enhanced ML Landslide Prediction System")
    print("=" * 60)
    
    # Initialize predictor
    predictor = EnhancedLandslidePredictor()
    
    # Test 1: Load training data
    print("\n📊 Test 1: Loading training data...")
    if predictor.load_training_data():
        print("✅ Training data loaded successfully")
        print(f"   - Total samples: {len(predictor.training_data)}")
        print(f"   - Features: {predictor.feature_names}")
        print(f"   - Landslide cases: {predictor.training_data['landslide'].sum()}")
    else:
        print("❌ Failed to load training data")
        return False
    
    # Test 2: Train models
    print("\n🤖 Test 2: Training models...")
    if predictor.train_models():
        print("✅ Models trained successfully")
        print(f"   - Models: {list(predictor.models.keys())}")
    else:
        print("❌ Failed to train models")
        return False
    
    # Test 3: Fetch satellite data
    print("\n🛰️  Test 3: Fetching satellite data...")
    satellite_data = predictor.fetch_satellite_data(11.2588, 75.7804, 2024)
    if satellite_data:
        print("✅ Satellite data fetched successfully")
        print(f"   - BSI: {satellite_data['BSI']:.3f}")
        print(f"   - NDVI: {satellite_data['NDVI']:.3f}")
        print(f"   - NDWI: {satellite_data['NDWI']:.3f}")
        print(f"   - Elevation: {satellite_data['elevation']:.1f}m")
    else:
        print("❌ Failed to fetch satellite data")
        return False
    
    # Test 4: Fetch rainfall forecast
    print("\n🌧️  Test 4: Fetching rainfall forecast...")
    rainfall_data = predictor.fetch_rainfall_forecast(11.2588, 75.7804)
    if rainfall_data:
        print("✅ Rainfall forecast fetched successfully")
        print(f"   - Current rainfall: {rainfall_data['current_rainfall']:.1f}mm")
        print(f"   - Total forecast: {rainfall_data['total_forecast_rainfall']:.1f}mm")
    else:
        print("❌ Failed to fetch rainfall forecast")
        return False
    
    # Test 5: Make prediction
    print("\n🔮 Test 5: Making landslide prediction...")
    prediction = predictor.predict_landslide_risk(11.2588, 75.7804, 2024)
    if prediction:
        print("✅ Prediction made successfully")
        ensemble = prediction['ensemble']
        print(f"   - Risk Level: {ensemble['risk_level']}")
        print(f"   - Probability: {ensemble['probability']:.3f}")
        print(f"   - Confidence: {ensemble['confidence']:.3f}")
        
        print("\n   Individual model predictions:")
        for model_name, model_pred in prediction['predictions'].items():
            print(f"     - {model_name}: {model_pred['risk_level']} ({model_pred['probability']:.3f})")
    else:
        print("❌ Failed to make prediction")
        return False
    
    # Test 6: Batch prediction
    print("\n📊 Test 6: Batch prediction...")
    locations = [
        {'lat': 11.2588, 'lon': 75.7804, 'name': 'Kozhikode'},
        {'lat': 8.5241, 'lon': 76.9366, 'name': 'Thiruvananthapuram'},
        {'lat': 10.8505, 'lon': 76.2711, 'name': 'Thrissur'}
    ]
    
    batch_results = predictor.batch_predict(locations)
    if batch_results:
        print(f"✅ Batch prediction completed: {len(batch_results)} predictions")
        for i, result in enumerate(batch_results):
            ensemble = result['ensemble']
            print(f"   - {locations[i]['name']}: {ensemble['risk_level']} ({ensemble['probability']:.3f})")
    else:
        print("❌ Failed to make batch predictions")
        return False
    
    # Test 7: Feature importance
    print("\n📈 Test 7: Feature importance...")
    importance = predictor.get_feature_importance()
    if importance:
        print("✅ Feature importance retrieved")
        for model_name, features in importance.items():
            print(f"\n   {model_name}:")
            sorted_features = sorted(features.items(), key=lambda x: x[1], reverse=True)
            for feature, importance_score in sorted_features[:3]:  # Top 3 features
                print(f"     - {feature}: {importance_score:.4f}")
    else:
        print("❌ Failed to get feature importance")
        return False
    
    print("\n🎉 All tests completed successfully!")
    print("=" * 60)
    return True

if __name__ == "__main__":
    success = test_enhanced_ml()
    if success:
        print("\n✅ Enhanced ML system is working correctly!")
        sys.exit(0)
    else:
        print("\n❌ Enhanced ML system has issues!")
        sys.exit(1)

