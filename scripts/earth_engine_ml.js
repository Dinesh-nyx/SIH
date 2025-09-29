// Google Earth Engine script for Kerala Landslide Risk Prediction
// This script extracts features, trains ML models, and generates risk predictions

// Define Kerala Area of Interest (AOI)
var AOI = ee.Geometry.Polygon([
  [[74.0, 8.0], [77.5, 8.0], [77.5, 12.8], [74.0, 12.8], [74.0, 8.0]]
]);

// Define Kerala districts/zones (simplified)
var keralaZones = ee.FeatureCollection([
  ee.Feature(ee.Geometry.Polygon([
    [[76.0, 11.5], [76.5, 11.5], [76.5, 12.0], [76.0, 12.0], [76.0, 11.5]]
  ]), {name: 'Wayanad', district: 'Wayanad', risk_level: 'High'}),
  
  ee.Feature(ee.Geometry.Polygon([
    [[76.5, 9.5], [77.0, 9.5], [77.0, 10.0], [76.5, 10.0], [76.5, 9.5]]
  ]), {name: 'Idukki', district: 'Idukki', risk_level: 'High'}),
  
  ee.Feature(ee.Geometry.Polygon([
    [[76.8, 8.0], [77.2, 8.0], [77.2, 8.5], [76.8, 8.5], [76.8, 8.0]]
  ]), {name: 'Thiruvananthapuram', district: 'Thiruvananthapuram', risk_level: 'Medium'})
]);

// Function to get Sentinel-2 composite for a given year
function getSentinel2Composite(year) {
  var startDate = year + '-07-01';
  var endDate = year + '-08-31';
  
  var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterDate(startDate, endDate)
    .filterBounds(AOI)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20));
  
  return s2.median().clip(AOI);
}

// Function to calculate vegetation indices
function calculateIndices(image) {
  var ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI');
  var ndwi = image.normalizedDifference(['B3', 'B8']).rename('NDWI');
  var bsi = image.expression(
    '((B11 + B4) - (B8 + B2)) / ((B11 + B4) + (B8 + B2))',
    {
      'B2': image.select('B2'),
      'B4': image.select('B4'),
      'B8': image.select('B8'),
      'B11': image.select('B11')
    }
  ).rename('BSI');
  
  return image.addBands([ndvi, ndwi, bsi]);
}

// Function to get terrain features
function getTerrainFeatures() {
  var srtm = ee.Image('USGS/SRTMGL1_003').clip(AOI);
  
  var elevation = srtm.select('elevation');
  var slope = ee.Terrain.slope(srtm).select('slope');
  var aspect = ee.Terrain.aspect(srtm).select('aspect');
  
  return ee.Image.cat([elevation, slope, aspect]);
}

// Function to get historical precipitation
function getHistoricalPrecipitation(year) {
  var startDate = year + '-07-01';
  var endDate = year + '-08-31';
  
  var chirps = ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY')
    .filterDate(startDate, endDate)
    .filterBounds(AOI)
    .sum()
    .rename('precipitation');
  
  return chirps.clip(AOI);
}

// Function to get forecast precipitation (from uploaded asset)
function getForecastPrecipitation(forecastAssetId) {
  var forecastImage = ee.Image(forecastAssetId);
  return forecastImage.clip(AOI).rename('forecast_precip');
}

// Function to create feature image for a given year
function makeFeatureImage(year, useForecast, forecastAssetId) {
  // Get Sentinel-2 composite
  var s2Composite = getSentinel2Composite(year);
  
  // Calculate vegetation indices
  var s2WithIndices = calculateIndices(s2Composite);
  
  // Get terrain features
  var terrain = getTerrainFeatures();
  
  // Get precipitation data
  var precipitation;
  if (useForecast && forecastAssetId) {
    precipitation = getForecastPrecipitation(forecastAssetId);
  } else {
    precipitation = getHistoricalPrecipitation(year);
  }
  
  // Combine all features
  var featureImage = s2WithIndices
    .addBands(terrain)
    .addBands(precipitation);
  
  return featureImage;
}

// Function to create landslide training data
function createLandslideTrainingData() {
  // Sample landslide points (in practice, import from NASA GLC or NRSC)
  var landslidePoints = ee.FeatureCollection([
    ee.Feature(ee.Geometry.Point([76.3, 11.8]), {landslide: 1, severity: 'High'}),
    ee.Feature(ee.Geometry.Point([76.8, 9.8]), {landslide: 1, severity: 'Medium'}),
    ee.Feature(ee.Geometry.Point([77.0, 8.3]), {landslide: 1, severity: 'Low'}),
    ee.Feature(ee.Geometry.Point([75.5, 10.5]), {landslide: 1, severity: 'High'}),
    ee.Feature(ee.Geometry.Point([76.2, 9.2]), {landslide: 1, severity: 'Medium'})
  ]);
  
  // Create buffer around landslide points
  var landslideBuffers = landslidePoints.map(function(feature) {
    return feature.buffer(100); // 100m buffer
  });
  
  // Create negative samples (stable areas)
  var negativeSamples = ee.FeatureCollection([
    ee.Feature(ee.Geometry.Point([76.1, 11.2]), {landslide: 0, severity: 'Stable'}),
    ee.Feature(ee.Geometry.Point([76.7, 9.3]), {landslide: 0, severity: 'Stable'}),
    ee.Feature(ee.Geometry.Point([77.1, 8.1]), {landslide: 0, severity: 'Stable'}),
    ee.Feature(ee.Geometry.Point([75.8, 10.8]), {landslide: 0, severity: 'Stable'}),
    ee.Feature(ee.Geometry.Point([76.4, 9.5]), {landslide: 0, severity: 'Stable'})
  ]);
  
  return landslidePoints.merge(negativeSamples);
}

// Function to train Random Forest model
function trainRandomForest(featureImage, trainingData) {
  // Sample training data from the feature image
  var trainingSamples = featureImage.sampleRegions({
    collection: trainingData,
    properties: ['landslide'],
    scale: 30,
    tileScale: 16
  });
  
  // Train Random Forest classifier
  var classifier = ee.Classifier.smileRandomForest({
    numberOfTrees: 100,
    variablesPerSplit: 3,
    minLeafPopulation: 5,
    bagFraction: 0.5,
    maxNodes: null
  }).train({
    features: trainingSamples,
    classProperty: 'landslide',
    inputProperties: featureImage.bandNames()
  });
  
  return classifier;
}

// Function to generate risk prediction
function generateRiskPrediction(featureImage, classifier) {
  // Classify the image
  var classified = featureImage.classify(classifier);
  
  // Get probability of landslide
  var landslideProbability = classified.select('probability');
  
  // Create risk levels based on probability thresholds
  var riskLevels = landslideProbability.expression(
    '(prob > 0.7) ? 3 : (prob > 0.4) ? 2 : 1',
    {prob: landslideProbability}
  ).rename('risk_level');
  
  return ee.Image.cat([landslideProbability, riskLevels]);
}

// Function to export results
function exportResults(predictionImage, year, useForecast) {
  var prefix = useForecast ? 'forecast_' : 'historical_';
  
  // Export probability map
  Export.image.toDrive({
    image: predictionImage.select('probability'),
    description: prefix + 'landslide_probability_' + year,
    folder: 'Kerala_Landslide_Risk',
    fileNamePrefix: prefix + 'probability_' + year,
    region: AOI,
    scale: 30,
    crs: 'EPSG:4326',
    maxPixels: 1e9
  });
  
  // Export risk levels
  Export.image.toDrive({
    image: predictionImage.select('risk_level'),
    description: prefix + 'risk_levels_' + year,
    folder: 'Kerala_Landslide_Risk',
    fileNamePrefix: prefix + 'risk_levels_' + year,
    region: AOI,
    scale: 30,
    crs: 'EPSG:4326',
    maxPixels: 1e9
  });
  
  // Export overlay for AR
  var rgbComposite = getSentinel2Composite(year).select(['B4', 'B3', 'B2']);
  var overlay = rgbComposite.visualize({
    bands: ['B4', 'B3', 'B2'],
    min: 0,
    max: 0.3
  }).blend(
    predictionImage.select('probability').visualize({
      min: 0,
      max: 1,
      palette: ['blue', 'yellow', 'red']
    })
  );
  
  Export.image.toDrive({
    image: overlay,
    description: prefix + 'ar_overlay_' + year,
    folder: 'Kerala_Landslide_Risk',
    fileNamePrefix: prefix + 'ar_overlay_' + year,
    region: AOI,
    scale: 10,
    crs: 'EPSG:4326',
    maxPixels: 1e9
  });
}

// Main execution function
function runLandslideRiskAnalysis(year, useForecast, forecastAssetId) {
  print('Starting Kerala Landslide Risk Analysis for year:', year);
  print('Using forecast data:', useForecast);
  
  // Create feature image
  var featureImage = makeFeatureImage(year, useForecast, forecastAssetId);
  print('Feature image created with bands:', featureImage.bandNames());
  
  // Create training data
  var trainingData = createLandslideTrainingData();
  print('Training data created with', trainingData.size(), 'samples');
  
  // Train model
  var classifier = trainRandomForest(featureImage, trainingData);
  print('Random Forest model trained');
  
  // Generate prediction
  var prediction = generateRiskPrediction(featureImage, classifier);
  print('Risk prediction generated');
  
  // Export results
  exportResults(prediction, year, useForecast);
  print('Results exported to Google Drive');
  
  // Add to map for visualization
  Map.addLayer(prediction.select('probability'), {
    min: 0,
    max: 1,
    palette: ['blue', 'yellow', 'red']
  }, 'Landslide Probability ' + year);
  
  Map.addLayer(prediction.select('risk_level'), {
    min: 1,
    max: 3,
    palette: ['green', 'yellow', 'red']
  }, 'Risk Levels ' + year);
  
  return {
    featureImage: featureImage,
    classifier: classifier,
    prediction: prediction,
    trainingData: trainingData
  };
}

// Function to analyze multiple years
function analyzeMultipleYears(years, useForecast, forecastAssetId) {
  var results = {};
  
  years.forEach(function(year) {
    print('Analyzing year:', year);
    results[year] = runLandslideRiskAnalysis(year, useForecast, forecastAssetId);
  });
  
  return results;
}

// Function to create risk summary statistics
function createRiskSummary(predictionImage) {
  var stats = predictionImage.select('risk_level').reduceRegion({
    reducer: ee.Reducer.frequencyHistogram(),
    geometry: AOI,
    scale: 30,
    maxPixels: 1e9
  });
  
  return stats;
}

// Function to generate zone-based risk assessment
function assessZoneRisk(predictionImage, zones) {
  var zoneStats = zones.map(function(zone) {
    var zoneGeometry = zone.geometry();
    var zonePrediction = predictionImage.clip(zoneGeometry);
    
    var stats = zonePrediction.select('probability').reduceRegion({
      reducer: ee.Reducer.mean().combine({
        reducer2: ee.Reducer.max(),
        sharedInputs: true
      }).combine({
        reducer2: ee.Reducer.min(),
        sharedInputs: true
      }),
      geometry: zoneGeometry,
      scale: 30,
      maxPixels: 1e9
    });
    
    return zone.set('risk_stats', stats);
  });
  
  return zoneStats;
}

// Example usage:
// Run analysis for historical data (2021)
var historicalResult = runLandslideRiskAnalysis('2021', false, null);

// Run analysis for forecast data (2025) - requires uploaded forecast asset
// var forecastAssetId = 'users/yourusername/forecast_precip_20250918';
// var forecastResult = runLandslideRiskAnalysis('2025', true, forecastAssetId);

// Analyze multiple years
// var years = ['2020', '2021', '2022'];
// var multiYearResults = analyzeMultipleYears(years, false, null);

// Set map center and zoom
Map.setCenter(76.5, 10.5, 8);
Map.addLayer(AOI, {color: 'blue'}, 'Kerala AOI');
Map.addLayer(keralaZones, {color: 'red'}, 'Kerala Zones');

print('Kerala Landslide Risk Analysis Script Loaded');
print('Available functions:');
print('- runLandslideRiskAnalysis(year, useForecast, forecastAssetId)');
print('- analyzeMultipleYears(years, useForecast, forecastAssetId)');
print('- createRiskSummary(predictionImage)');
print('- assessZoneRisk(predictionImage, zones)');
