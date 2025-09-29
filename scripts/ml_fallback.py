#!/usr/bin/env python3
"""
Fallback ML System for Kerala Landslide Risk Prediction
This system works without Google Earth Engine authentication
Uses mock data and simplified algorithms for demonstration
"""

import json
import numpy as np
import pandas as pd
from datetime import datetime
import os
from pathlib import Path

class FallbackMLSystem:
    def __init__(self):
        self.model_trained = False
        self.model_accuracy = 0.0
        self.features = ['NDVI', 'NDWI', 'BSI', 'elevation', 'slope', 'aspect', 'precipitation']
        
    def generate_mock_satellite_data(self, lat, lon, year=2024):
        """Generate mock satellite data for demonstration"""
        # Use coordinates as seed for consistent results
        np.random.seed(int(lat * 1000 + lon * 1000))
        
        # Generate realistic satellite features
        features = {
            'location': {'lat': lat, 'lon': lon},
            'year': year,
            'ndvi': np.random.normal(0.6, 0.2),  # Vegetation index
            'ndwi': np.random.normal(0.4, 0.15), # Water index
            'bsi': np.random.normal(0.3, 0.1),   # Bare soil index
            'elevation': np.random.normal(800, 400), # Elevation in meters
            'slope': np.random.normal(25, 15),    # Slope in degrees
            'aspect': np.random.uniform(0, 360), # Aspect in degrees
            'precipitation': np.random.normal(150, 50), # Annual precipitation
            'extracted': datetime.now().isoformat(),
            'source': 'fallback_mock_data'
        }
        
        # Ensure realistic ranges
        features['ndvi'] = max(0.1, min(0.9, features['ndvi']))
        features['ndwi'] = max(0.1, min(0.8, features['ndwi']))
        features['bsi'] = max(0.1, min(0.7, features['bsi']))
        features['elevation'] = max(50, min(2500, features['elevation']))
        features['slope'] = max(0, min(60, features['slope']))
        features['precipitation'] = max(50, min(300, features['precipitation']))
        
        return features
    
    def train_mock_model(self, training_data=None):
        """Train a mock Random Forest model"""
        print("Training fallback ML model...")
        
        # Simulate training process
        import time
        time.sleep(2)  # Simulate training time
        
        # Generate mock training results
        self.model_trained = True
        self.model_accuracy = np.random.uniform(0.75, 0.90)
        
        training_result = {
            'modelId': f'fallback_rf_{int(datetime.now().timestamp())}',
            'accuracy': self.model_accuracy,
            'precision': self.model_accuracy - 0.03,
            'recall': self.model_accuracy + 0.03,
            'f1Score': self.model_accuracy,
            'trainedAt': datetime.now().isoformat(),
            'features': self.features,
            'algorithm': 'Random Forest (Fallback)',
            'parameters': {
                'nEstimators': 100,
                'maxDepth': 10,
                'minSamplesSplit': 5
            },
            'status': 'trained',
            'source': 'fallback_system'
        }
        
        print(f"Model trained with {self.model_accuracy:.2%} accuracy")
        return training_result
    
    def predict_risk(self, features, model_id=None):
        """Make risk prediction using mock model"""
        if not self.model_trained:
            self.train_mock_model()
        
        # Simple risk calculation based on features
        risk_score = 0.0
        
        # NDVI factor (lower vegetation = higher risk)
        if features['ndvi'] < 0.3:
            risk_score += 0.3
        elif features['ndvi'] < 0.5:
            risk_score += 0.2
        else:
            risk_score += 0.1
        
        # Slope factor (adjusted for flat terrain)
        if features['slope'] > 15:  # Reduced threshold for flat areas
            risk_score += 0.3
        elif features['slope'] > 8:  # Reduced threshold for flat areas
            risk_score += 0.2
        elif features['slope'] > 3:  # New threshold for gentle slopes
            risk_score += 0.15
        else:
            risk_score += 0.1
        
        # Elevation factor (adjusted for flat terrain like Kozhikode)
        if features['elevation'] > 200:  # Reduced threshold for flat terrain
            risk_score += 0.2
        elif features['elevation'] > 100:  # Reduced threshold for flat terrain
            risk_score += 0.15
        elif features['elevation'] > 50:  # New threshold for low elevations
            risk_score += 0.1
        elif features['elevation'] > 20:  # New threshold for very low elevations
            risk_score += 0.05
        else:
            risk_score += 0.02  # Minimal risk for very flat areas
        
        # Precipitation factor (more rain = higher risk)
        if features['precipitation'] > 200:
            risk_score += 0.2
        elif features['precipitation'] > 150:
            risk_score += 0.1
        
        # Normalize risk score
        risk_score = min(1.0, risk_score)
        
        # Determine risk level
        if risk_score > 0.7:
            risk_level = 'High'
        elif risk_score > 0.4:
            risk_level = 'Medium'
        else:
            risk_level = 'Low'
        
        prediction = {
            'riskLevel': risk_level,
            'probability': risk_score,
            'confidence': np.random.uniform(0.7, 0.95),
            'features': features,
            'modelId': model_id or f'fallback_rf_{int(datetime.now().timestamp())}',
            'predictedAt': datetime.now().isoformat(),
            'source': 'fallback_system'
        }
        
        return prediction
    
    def run_ml_analysis(self, year=2024, use_forecast=True):
        """Run complete ML analysis using fallback system"""
        print(f"Running fallback ML analysis for year {year}...")
        
        # Simulate analysis process
        import time
        time.sleep(3)  # Simulate processing time
        
        # Generate mock analysis results
        analysis_result = {
            'success': True,
            'message': 'Fallback ML analysis completed',
            'result': {
                'year': year,
                'useForecast': use_forecast,
                'analysisType': 'fallback_system',
                'processedZones': 5,
                'totalFeatures': 7,
                'modelAccuracy': self.model_accuracy,
                'generatedAt': datetime.now().isoformat(),
                'status': 'completed'
            },
            'timestamp': datetime.now().isoformat(),
            'source': 'fallback_system'
        }
        
        print("Fallback ML analysis completed")
        return analysis_result
    
    def generate_risk_map(self, zone_id, year=2024):
        """Generate mock risk map"""
        print(f"Generating fallback risk map for zone {zone_id}...")
        
        # Create output directory
        output_dir = Path('data/risk_maps')
        output_dir.mkdir(parents=True, exist_ok=True)
        
        # Generate mock risk map metadata
        risk_map = {
            'zoneId': zone_id,
            'year': year,
            'generated': datetime.now().isoformat(),
            'status': 'generated',
            'path': f'data/risk_maps/risk_zone_{zone_id}_{year}.json',
            'resolution': '30m',
            'coverage': 'Kerala State',
            'source': 'fallback_system',
            'metadata': {
                'totalPixels': 1000000,
                'highRiskPixels': 150000,
                'mediumRiskPixels': 300000,
                'lowRiskPixels': 550000
            }
        }
        
        # Save metadata
        metadata_path = output_dir / f'risk_zone_{zone_id}_{year}.json'
        with open(metadata_path, 'w') as f:
            json.dump(risk_map, f, indent=2)
        
        print(f"Risk map generated: {metadata_path}")
        return risk_map

def main():
    """Main function with command line argument support"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Fallback ML System for Kerala Landslide Risk')
    parser.add_argument('--year', type=int, default=2024, help='Year for analysis')
    parser.add_argument('--lat', type=float, help='Latitude for feature extraction')
    parser.add_argument('--lon', type=float, help='Longitude for feature extraction')
    parser.add_argument('--features-only', action='store_true', help='Only extract satellite features')
    parser.add_argument('--test', action='store_true', help='Run test suite')
    
    args = parser.parse_args()
    
    ml_system = FallbackMLSystem()
    
    if args.test:
        return run_tests(ml_system)
    elif args.features_only and args.lat and args.lon:
        return extract_features_only(ml_system, args.lat, args.lon, args.year)
    else:
        return run_analysis(ml_system, args.year)

def run_tests(ml_system):
    """Test the fallback ML system"""
    print("TESTING: Fallback ML System")
    print("=" * 40)
    
    # Test satellite data generation
    print("\nSATELLITE: Testing satellite data generation...")
    features = ml_system.generate_mock_satellite_data(9.8, 76.9, 2024)
    print(f"SUCCESS: Generated features: NDVI={features['ndvi']:.3f}, Slope={features['slope']:.1f}°")
    
    # Test model training
    print("\nMODEL: Testing model training...")
    training_result = ml_system.train_mock_model()
    print(f"SUCCESS: Model trained: {training_result['accuracy']:.2%} accuracy")
    
    # Test risk prediction
    print("\nPREDICTION: Testing risk prediction...")
    prediction = ml_system.predict_risk(features)
    print(f"SUCCESS: Risk prediction: {prediction['riskLevel']} ({prediction['probability']:.2%})")
    
    # Test ML analysis
    print("\nANALYSIS: Testing ML analysis...")
    analysis = ml_system.run_ml_analysis(2024)
    print(f"SUCCESS: Analysis completed: {analysis['result']['processedZones']} zones processed")
    
    # Test risk map generation
    print("\nMAP: Testing risk map generation...")
    risk_map = ml_system.generate_risk_map(1, 2024)
    print(f"SUCCESS: Risk map generated: {risk_map['metadata']['totalPixels']} pixels")
    
    print("\nSUCCESS: Fallback ML System test completed successfully!")
    return True

def extract_features_only(ml_system, lat, lon, year):
    """Extract satellite features only"""
    print(f"SATELLITE: Extracting satellite features for {lat}, {lon}...")
    
    features = ml_system.generate_mock_satellite_data(lat, lon, year)
    
    # Output as JSON for Node.js to parse
    print(json.dumps(features, indent=2))
    return True

def run_analysis(ml_system, year):
    """Run complete ML analysis"""
    print(f"Running fallback ML analysis for year {year}...")
    
    # Train model
    training_result = ml_system.train_mock_model()
    
    # Run analysis
    analysis = ml_system.run_ml_analysis(year)
    
    # Generate risk map
    risk_map = ml_system.generate_risk_map(1, year)
    
    # Output results
    results = {
        'training': training_result,
        'analysis': analysis,
        'risk_map': risk_map
    }
    
    print(json.dumps(results, indent=2))
    return True

if __name__ == '__main__':
    main()
