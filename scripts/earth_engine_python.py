#!/usr/bin/env python3
"""
Google Earth Engine Python Integration for Kerala Landslide Risk Prediction
This script handles the actual Earth Engine operations using the Python API
"""

import os
import json
import sys
import ee
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import argparse
import logging

# Set up logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class KeralaLandslideML:
    def __init__(self, project_id=None, credentials_path=None):
        """Initialize Earth Engine with authentication"""
        self.project_id = project_id or os.getenv('EE_PROJECT_ID', 'kerala-landslide-risk')
        self.credentials_path = credentials_path or os.getenv('GOOGLE_APPLICATION_CREDENTIALS')
        
        # Initialize Earth Engine
        try:
            if self.credentials_path and os.path.exists(self.credentials_path):
                # Use service account credentials
                credentials = ee.ServiceAccountCredentials(None, self.credentials_path)
                ee.Initialize(credentials, project=self.project_id)
                logger.info(f"✅ Earth Engine initialized with project: {self.project_id}")
            else:
                # Try to initialize with default credentials
                ee.Initialize(project=self.project_id)
                logger.info(f"✅ Earth Engine initialized with default credentials")
        except Exception as e:
            logger.error(f"❌ Failed to initialize Earth Engine: {e}")
            raise
    
    def define_kerala_aoi(self):
        """Define Kerala Area of Interest"""
        return ee.Geometry.Polygon([
            [[74.0, 8.0], [77.5, 8.0], [77.5, 12.8], [74.0, 12.8], [74.0, 8.0]]
        ])
    
    def get_sentinel2_composite(self, year, aoi):
        """Get Sentinel-2 composite for a given year"""
        start_date = f"{year}-07-01"
        end_date = f"{year}-08-31"
        
        s2 = (ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
              .filterDate(start_date, end_date)
              .filterBounds(aoi)
              .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20)))
        
        return s2.median().clip(aoi)
    
    def calculate_vegetation_indices(self, image):
        """Calculate vegetation indices from Sentinel-2 image"""
        # NDVI (Normalized Difference Vegetation Index)
        ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI')
        
        # NDWI (Normalized Difference Water Index)
        ndwi = image.normalizedDifference(['B3', 'B8']).rename('NDWI')
        
        # BSI (Bare Soil Index)
        bsi = image.expression(
            '((B11 + B4) - (B8 + B2)) / ((B11 + B4) + (B8 + B2))',
            {
                'B2': image.select('B2'),
                'B4': image.select('B4'),
                'B8': image.select('B8'),
                'B11': image.select('B11')
            }
        ).rename('BSI')
        
        return image.addBands([ndvi, ndwi, bsi])
    
    def get_srtm_data(self, aoi):
        """Get SRTM elevation data"""
        srtm = ee.Image('USGS/SRTMGL1_003').clip(aoi)
        
        # Calculate slope and aspect
        slope = ee.Terrain.slope(srtm).rename('slope')
        aspect = ee.Terrain.aspect(srtm).rename('aspect')
        
        return srtm.addBands([slope, aspect])
    
    def get_precipitation_data(self, year, aoi):
        """Get CHIRPS precipitation data"""
        start_date = f"{year}-01-01"
        end_date = f"{year}-12-31"
        
        chirps = (ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY')
                  .filterDate(start_date, end_date)
                  .filterBounds(aoi))
        
        # Calculate annual precipitation
        annual_precip = chirps.sum().rename('annual_precip')
        
        # Calculate monthly precipitation
        monthly_precip = chirps.map(
            lambda img: img.set('month', img.date().get('month'))
        ).reduce(ee.Reducer.sum().group(1, 'month'))
        
        return annual_precip.clip(aoi)
    
    def create_feature_image(self, year, aoi):
        """Create feature image combining all data sources"""
        logger.info(f"Creating feature image for year {year}")
        
        # Get satellite data
        s2_image = self.get_sentinel2_composite(year, aoi)
        s2_with_indices = self.calculate_vegetation_indices(s2_image)
        
        # Get terrain data
        terrain_data = self.get_srtm_data(aoi)
        
        # Get precipitation data
        precip_data = self.get_precipitation_data(year, aoi)
        
        # Combine all features
        feature_image = s2_with_indices.addBands(terrain_data).addBands(precip_data)
        
        logger.info(f"Feature image created with bands: {feature_image.bandNames().getInfo()}")
        return feature_image
    
    def create_training_data(self, aoi):
        """Create training data for landslide risk classification"""
        logger.info("Creating training data")
        
        # Define known landslide-prone areas (simplified)
        landslide_points = ee.FeatureCollection([
            ee.Feature(ee.Geometry.Point([76.2, 11.8]), {'landslide': 1, 'risk': 'High'}),
            ee.Feature(ee.Geometry.Point([76.7, 9.8]), {'landslide': 1, 'risk': 'High'}),
            ee.Feature(ee.Geometry.Point([76.9, 8.2]), {'landslide': 1, 'risk': 'Medium'}),
            ee.Feature(ee.Geometry.Point([75.5, 10.5]), {'landslide': 0, 'risk': 'Low'}),
            ee.Feature(ee.Geometry.Point([77.0, 9.0]), {'landslide': 0, 'risk': 'Low'}),
        ])
        
        return landslide_points
    
    def train_random_forest(self, feature_image, training_data):
        """Train Random Forest classifier"""
        logger.info("Training Random Forest classifier")
        
        # Sample training data from feature image
        training_samples = feature_image.sampleRegions(
            collection=training_data,
            properties=['landslide', 'risk'],
            scale=30
        )
        
        # Train classifier
        classifier = ee.Classifier.smileRandomForest(
            numberOfTrees=100,
            variablesPerSplit=3,
            minLeafPopulation=5
        ).train(
            features=training_samples,
            classProperty='landslide',
            inputProperties=feature_image.bandNames()
        )
        
        logger.info("Random Forest classifier trained")
        return classifier
    
    def generate_risk_prediction(self, feature_image, classifier):
        """Generate risk prediction using trained classifier"""
        logger.info("Generating risk prediction")
        
        # Classify the image
        classified = feature_image.classify(classifier)
        
        # Create risk level image
        risk_levels = classified.expression(
            'if (b(0) > 0.7) { 3 } else if (b(0) > 0.4) { 2 } else { 1 }',
            {'b': classified}
        ).rename('risk_level')
        
        # Combine probability and risk level
        prediction = classified.addBands(risk_levels)
        
        logger.info("Risk prediction generated")
        return prediction
    
    def export_results(self, prediction, year, output_dir):
        """Export results to Google Drive and local files"""
        logger.info(f"Exporting results for year {year}")
        
        # Export probability map
        prob_task = ee.batch.Export.image.toDrive(
            image=prediction.select('classification'),
            description=f'landslide_probability_{year}',
            folder='Kerala_Landslide_Risk',
            fileNamePrefix=f'landslide_prob_{year}',
            region=prediction.geometry(),
            scale=30,
            crs='EPSG:4326',
            maxPixels=1e9
        )
        
        # Export risk level map
        risk_task = ee.batch.Export.image.toDrive(
            image=prediction.select('risk_level'),
            description=f'landslide_risk_levels_{year}',
            folder='Kerala_Landslide_Risk',
            fileNamePrefix=f'landslide_risk_{year}',
            region=prediction.geometry(),
            scale=30,
            crs='EPSG:4326',
            maxPixels=1e9
        )
        
        # Start export tasks
        prob_task.start()
        risk_task.start()
        
        logger.info("Export tasks started")
        
        # Save metadata locally
        metadata = {
            'year': year,
            'export_tasks': {
                'probability': prob_task.id,
                'risk_levels': risk_task.id
            },
            'generated': datetime.now().isoformat(),
            'status': 'exporting'
        }
        
        os.makedirs(output_dir, exist_ok=True)
        metadata_path = os.path.join(output_dir, f'landslide_analysis_{year}.json')
        
        with open(metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2)
        
        logger.info(f"Metadata saved to {metadata_path}")
        
        return metadata
    
    def run_analysis(self, year, output_dir='data/risk_maps'):
        """Run complete landslide risk analysis"""
        logger.info(f"Starting landslide risk analysis for year {year}")
        
        try:
            # Define area of interest
            aoi = self.define_kerala_aoi()
            
            # Create feature image
            feature_image = self.create_feature_image(year, aoi)
            
            # Create training data
            training_data = self.create_training_data(aoi)
            
            # Train classifier
            classifier = self.train_random_forest(feature_image, training_data)
            
            # Generate prediction
            prediction = self.generate_risk_prediction(feature_image, classifier)
            
            # Export results
            metadata = self.export_results(prediction, year, output_dir)
            
            logger.info("✅ Landslide risk analysis completed successfully")
            return metadata
            
        except Exception as e:
            logger.error(f"❌ Error in landslide risk analysis: {e}")
            raise

def main():
    parser = argparse.ArgumentParser(description='Kerala Landslide Risk ML Analysis')
    parser.add_argument('--year', type=int, default=datetime.now().year,
                       help='Year for analysis (default: current year)')
    parser.add_argument('--output-dir', default='data/risk_maps',
                       help='Output directory for results')
    parser.add_argument('--project-id', help='Google Cloud Project ID')
    parser.add_argument('--credentials', help='Path to service account credentials')
    
    args = parser.parse_args()
    
    try:
        # Initialize ML analysis
        ml_analysis = KeralaLandslideML(
            project_id=args.project_id,
            credentials_path=args.credentials
        )
        
        # Run analysis
        result = ml_analysis.run_analysis(args.year, args.output_dir)
        
        print(json.dumps(result, indent=2))
        
    except Exception as e:
        logger.error(f"Analysis failed: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()
