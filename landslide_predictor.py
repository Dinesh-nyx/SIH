#!/usr/bin/env python3
"""
Landslide Prediction Script
Uses trained models to predict landslide probability for new data
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
import joblib
import warnings
warnings.filterwarnings('ignore')

class LandslidePredictor:
    def __init__(self):
        self.scaler = None
        self.models = {}
        self.feature_names = ['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope']
        
    def load_models(self):
        """Load pre-trained models and scaler"""
        try:
            # Load scaler
            self.scaler = joblib.load('scaler.pkl')
            
            # Load models
            model_files = {
                'Random Forest': 'model_random_forest.pkl',
                'Gradient Boosting': 'model_gradient_boosting.pkl',
                'SVM': 'model_svm.pkl',
                'Logistic Regression': 'model_logistic_regression.pkl'
            }
            
            for name, filename in model_files.items():
                try:
                    self.models[name] = joblib.load(filename)
                    print(f"Loaded {name} model successfully")
                except FileNotFoundError:
                    print(f"Model file {filename} not found, skipping {name}")
            
            print(f"Successfully loaded {len(self.models)} models")
            return True
            
        except FileNotFoundError:
            print("Model files not found. Please train models first using simple_landslide_training.py")
            return False
    
    def train_fresh_models(self):
        """Train models from scratch if saved models are not available"""
        print("Training fresh models...")
        
        # Load and prepare data
        df_pre = pd.read_csv('Landslide_ML_Dataset_With_Indices (1).csv')
        df_post = pd.read_csv('Wayanad_Landslide_ML_2023_2025 (1).csv')
        
        # Add labels
        df_pre['landslide_occurred'] = 0
        df_post['landslide_occurred'] = 1
        
        # Combine datasets
        common_features = ['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope']
        df_pre_clean = df_pre[common_features + ['landslide_occurred']].copy()
        df_post_clean = df_post[common_features + ['landslide_occurred']].copy()
        
        combined_data = pd.concat([df_pre_clean, df_post_clean], ignore_index=True)
        
        # Prepare features
        X = combined_data[common_features]
        y = combined_data['landslide_occurred']
        
        # Scale features
        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X)
        
        # Train models
        models = {
            'Random Forest': RandomForestClassifier(n_estimators=100, random_state=42),
            'Gradient Boosting': GradientBoostingClassifier(n_estimators=100, random_state=42),
            'SVM': SVC(probability=True, random_state=42),
            'Logistic Regression': LogisticRegression(random_state=42, max_iter=1000),
        }
        
        for name, model in models.items():
            print(f"Training {name}...")
            model.fit(X_scaled, y)
            self.models[name] = model
        
        print("Models trained successfully!")
        return True
    
    def predict(self, data):
        """
        Predict landslide probability for new data
        
        Args:
            data: DataFrame or array with features ['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope']
        
        Returns:
            Dictionary with predictions from all models
        """
        if not self.models:
            print("No models loaded. Please load models first.")
            return None
        
        # Convert to DataFrame if needed
        if isinstance(data, np.ndarray):
            data = pd.DataFrame(data, columns=self.feature_names)
        elif isinstance(data, list):
            data = pd.DataFrame([data], columns=self.feature_names)
        
        # Ensure all required features are present
        missing_features = set(self.feature_names) - set(data.columns)
        if missing_features:
            print(f"Missing features: {missing_features}")
            return None
        
        # Select and order features
        X = data[self.feature_names]
        
        # Scale features
        X_scaled = self.scaler.transform(X)
        
        # Make predictions
        predictions = {}
        for name, model in self.models.items():
            pred = model.predict(X_scaled)
            pred_proba = model.predict_proba(X_scaled)[:, 1] if hasattr(model, 'predict_proba') else None
            
            predictions[name] = {
                'prediction': pred,
                'probability': pred_proba,
                'landslide_risk': 'HIGH' if pred[0] == 1 else 'LOW',
                'confidence': max(pred_proba[0], 1 - pred_proba[0]) if pred_proba is not None else None
            }
        
        return predictions
    
    def predict_single(self, BSI, NDVI, NDWI, aspect, elevation, landcover, rainfall, slope):
        """
        Predict landslide probability for a single data point
        
        Args:
            BSI, NDVI, NDWI, aspect, elevation, landcover, rainfall, slope: Feature values
        
        Returns:
            Dictionary with predictions
        """
        data = pd.DataFrame([{
            'BSI': BSI,
            'NDVI': NDVI,
            'NDWI': NDWI,
            'aspect': aspect,
            'elevation': elevation,
            'landcover': landcover,
            'rainfall': rainfall,
            'slope': slope
        }])
        
        return self.predict(data)
    
    def get_feature_importance(self):
        """Get feature importance from tree-based models"""
        importance_data = {}
        
        for name, model in self.models.items():
            if hasattr(model, 'feature_importances_'):
                importance_data[name] = dict(zip(self.feature_names, model.feature_importances_))
        
        return importance_data

def main():
    """Example usage of the predictor"""
    print("=== LANDSLIDE PREDICTION SYSTEM ===")
    
    # Initialize predictor
    predictor = LandslidePredictor()
    
    # Try to load pre-trained models, otherwise train fresh
    if not predictor.load_models():
        predictor.train_fresh_models()
    
    # Example prediction
    print("\n=== EXAMPLE PREDICTION ===")
    
    # Example data point (you can modify these values)
    example_data = {
        'BSI': -0.25,
        'NDVI': 0.75,
        'NDWI': -0.70,
        'aspect': 45,
        'elevation': 1000,
        'landcover': 3,
        'rainfall': 1200,  # High rainfall - likely to trigger landslide
        'slope': 25
    }
    
    print("Input data:")
    for feature, value in example_data.items():
        print(f"  {feature}: {value}")
    
    # Make prediction
    predictions = predictor.predict_single(**example_data)
    
    print("\nPredictions:")
    for model_name, result in predictions.items():
        print(f"\n{model_name}:")
        print(f"  Prediction: {result['prediction'][0]} ({'LANDSLIDE' if result['prediction'][0] == 1 else 'NO LANDSLIDE'})")
        print(f"  Probability: {result['probability'][0]:.4f}")
        print(f"  Risk Level: {result['landslide_risk']}")
        print(f"  Confidence: {result['confidence']:.4f}")
    
    # Feature importance
    print("\n=== FEATURE IMPORTANCE ===")
    importance = predictor.get_feature_importance()
    for model_name, features in importance.items():
        print(f"\n{model_name}:")
        sorted_features = sorted(features.items(), key=lambda x: x[1], reverse=True)
        for feature, importance_score in sorted_features:
            print(f"  {feature}: {importance_score:.4f}")
    
    print("\n=== PREDICTION COMPLETED ===")

if __name__ == "__main__":
    main()
