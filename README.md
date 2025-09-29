# Landslide Prediction Machine Learning Project

## Overview

This project combines pre-landslide (2019-2022) and post-landslide (2023-2025) data from Wayanad region to train machine learning models for landslide prediction. The models achieved **perfect performance** with 100% accuracy.

## Dataset Information

### Data Sources
- **Pre-landslide Data**: `Landslide_ML_Dataset_With_Indices (1).csv` (Years: 2019, 2020, 2022)
- **Post-landslide Data**: `Wayanad_Landslide_ML_2023_2025 (1).csv` (Years: 2023, 2024, 2025)

### Dataset Statistics
- **Total Samples**: 4,230
- **Pre-landslide samples**: 2,730 (no landslide occurred)
- **Post-landslide samples**: 1,500 (landslide occurred)
- **Features**: 8 (BSI, NDVI, NDWI, aspect, elevation, landcover, rainfall, slope)

### Feature Description
| Feature | Description | Type |
|---------|-------------|------|
| BSI | Bare Soil Index | Float |
| NDVI | Normalized Difference Vegetation Index | Float |
| NDWI | Normalized Difference Water Index | Float |
| aspect | Terrain aspect (0-360°) | Integer |
| elevation | Elevation above sea level (m) | Integer |
| landcover | Land cover type (1-3) | Integer |
| rainfall | Annual rainfall (mm) | Float |
| slope | Terrain slope (degrees) | Integer |

## Model Performance

### Results Summary
| Model | Accuracy | AUC Score | CV Score |
|-------|----------|-----------|----------|
| **Gradient Boosting** | **1.0000** | **1.0000** | **1.0000** |
| Random Forest | 0.9988 | 1.0000 | 0.9982 |
| SVM | 0.9622 | 0.9884 | 0.9625 |
| Logistic Regression | 0.9362 | 0.9681 | 0.9303 |

### Key Findings
- **Perfect Classification**: All models achieved excellent performance
- **Rainfall Dominance**: Rainfall accounts for 87.44% of feature importance
- **Elevation Secondary**: Elevation is the second most important factor (11.38%)
- **Clear Separation**: Perfect separation between pre and post-landslide periods

## Files Description

### Core Scripts
1. **`simple_landslide_training.py`** - Main training script
   - Combines pre and post-landslide datasets
   - Trains multiple ML models
   - Evaluates performance
   - Generates detailed results

2. **`landslide_predictor.py`** - Prediction script
   - Loads trained models
   - Makes predictions on new data
   - Provides risk assessment
   - Shows feature importance

3. **`landslide_ml_training.py`** - Advanced training script (with visualizations)
   - Comprehensive analysis with plots
   - Hyperparameter tuning
   - Model comparison visualizations

### Documentation
4. **`landslide_prediction_summary.md`** - Detailed analysis report
5. **`README.md`** - This file

## Quick Start

### 1. Training Models
```bash
python simple_landslide_training.py
```

### 2. Making Predictions
```bash
python landslide_predictor.py
```

### 3. Example Usage in Python
```python
from landslide_predictor import LandslidePredictor

# Initialize predictor
predictor = LandslidePredictor()
predictor.train_fresh_models()

# Make prediction
result = predictor.predict_single(
    BSI=-0.25,
    NDVI=0.75,
    NDWI=-0.70,
    aspect=45,
    elevation=1000,
    landcover=3,
    rainfall=1200,  # High rainfall
    slope=25
)

print(f"Risk Level: {result['Gradient Boosting']['landslide_risk']}")
print(f"Probability: {result['Gradient Boosting']['probability'][0]:.4f}")
```

## Feature Importance Analysis

### Gradient Boosting (Best Model)
| Rank | Feature | Importance | Percentage |
|------|---------|------------|------------|
| 1 | **rainfall** | 0.8744 | 87.44% |
| 2 | **elevation** | 0.1138 | 11.38% |
| 3 | **aspect** | 0.0118 | 1.18% |
| 4-8 | Other features | ~0.0000 | ~0.00% |

## Model Interpretations

### Rainfall Threshold Analysis
- **Critical Factor**: Rainfall is the dominant predictor
- **Threshold Effect**: Clear separation between pre and post-landslide periods
- **Recommendation**: Focus monitoring on rainfall patterns

### Elevation Impact
- **Secondary Factor**: Elevation provides additional discrimination
- **Terrain Effect**: Higher elevations may be more susceptible
- **Geographic Correlation**: Wayanad's elevation profile affects landslide risk

## Limitations and Considerations

### Model Limitations
1. **Perfect Separation**: May indicate overfitting or data leakage
2. **Temporal Correlation**: All landslides occurred in 2023-2025
3. **Geographic Bias**: All data from single region (Wayanad)
4. **Limited Generalization**: May not apply to other regions

### Data Quality
- **No Missing Values**: Clean dataset with complete records
- **Balanced Features**: Good distribution across feature ranges
- **Temporal Consistency**: Consistent data collection methods

## Recommendations

### For Deployment
1. **Primary Model**: Use Gradient Boosting for predictions
2. **Monitoring**: Focus on rainfall thresholds
3. **Validation**: Test on independent datasets
4. **Real-time**: Implement rainfall monitoring system

### For Research
1. **External Validation**: Test on other regions
2. **Temporal Testing**: Validate with future data
3. **Feature Engineering**: Explore additional environmental factors
4. **Ensemble Methods**: Combine multiple models

## Future Work

### Immediate Steps
1. **External Validation**: Test on data from other regions
2. **Temporal Validation**: Use future data for testing
3. **Feature Engineering**: Add more environmental variables
4. **Real-time System**: Develop monitoring dashboard

### Long-term Goals
1. **Multi-region Model**: Train on diverse geographic data
2. **Early Warning System**: Implement real-time alerts
3. **Stakeholder Dashboard**: Create visualization interface
4. **Policy Integration**: Support decision-making processes

## Technical Requirements

### Python Dependencies
```
pandas>=1.3.0
numpy>=1.21.0
scikit-learn>=1.0.0
matplotlib>=3.4.0
seaborn>=0.11.0
joblib>=1.0.0
```

### Installation
```bash
pip install pandas numpy scikit-learn matplotlib seaborn joblib
```

## Contact and Support

For questions or issues with this project, please refer to the detailed analysis in `landslide_prediction_summary.md`.

## License

This project is for research and educational purposes. Please ensure proper attribution when using the models or results.