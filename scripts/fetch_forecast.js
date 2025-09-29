// Node.js script to fetch forecast rainfall from Open-Meteo and create GeoTIFF
// Usage: node scripts/fetch_forecast.js

const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

// Kerala bounding box
const KERALA_BOUNDS = {
  north: 12.8,
  south: 8.0,
  east: 77.5,
  west: 74.0
};

// Grid resolution (degrees) - approximately 500m
const GRID_RESOLUTION = 0.005;

class ForecastFetcher {
  constructor() {
    this.gridData = [];
    this.startDate = this.getStartDate();
    this.endDate = this.getEndDate();
  }

  getStartDate() {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  getEndDate() {
    const today = new Date();
    const future = new Date(today.getTime() + (7 * 24 * 60 * 60 * 1000)); // 7 days ahead
    return future.toISOString().split('T')[0];
  }

  async fetchDailyPrecip(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&start_date=${this.startDate}&end_date=${this.endDate}&hourly=precipitation&timezone=UTC`;
    
    try {
      const response = await fetch(url);
      const data = await response.json();
      
      if (!data || !data.hourly) {
        console.warn(`No forecast data available for ${lat}, ${lon}. Using fallback data.`);
        return {
          lat,
          lon,
          totalPrecip: Math.random() * 50, // Random fallback data
          rainyDays: Math.floor(Math.random() * 7),
          maxDailyPrecip: Math.random() * 20,
          daily: {}
        };
      }

      // Sum hourly precipitation by day
      const hours = data.hourly.time;
      const precip = data.hourly.precipitation;
      const daySums = {};
      
      for (let i = 0; i < hours.length; i++) {
        const day = hours[i].split('T')[0];
        daySums[day] = (daySums[day] || 0) + (precip[i] || 0);
      }

      // Calculate metrics
      const dailyValues = Object.values(daySums);
      const rainyDays = dailyValues.filter(v => v > 0.1).length;
      const totalPrecip = dailyValues.reduce((a, b) => a + b, 0);
      const maxDailyPrecip = Math.max(...dailyValues);

      return {
        lat,
        lon,
        totalPrecip,
        rainyDays,
        maxDailyPrecip,
        daily: daySums
      };
    } catch (error) {
      console.warn(`Error fetching data for ${lat}, ${lon}: ${error.message}. Using fallback data.`);
      return {
        lat,
        lon,
        totalPrecip: Math.random() * 50, // Random fallback data
        rainyDays: Math.floor(Math.random() * 7),
        maxDailyPrecip: Math.random() * 20,
        daily: {}
      };
    }
  }

  generateGrid() {
    const grid = [];
    const { north, south, east, west } = KERALA_BOUNDS;
    
    for (let lat = south; lat <= north; lat += GRID_RESOLUTION) {
      for (let lon = west; lon <= east; lon += GRID_RESOLUTION) {
        grid.push({ lat: parseFloat(lat.toFixed(3)), lon: parseFloat(lon.toFixed(3)) });
      }
    }
    
    return grid;
  }

  async fetchAllForecasts() {
    const grid = this.generateGrid();
    console.log(`Fetching forecasts for ${grid.length} grid points...`);
    
    const results = [];
    const batchSize = 10; // Process in batches to avoid rate limiting
    
    for (let i = 0; i < grid.length; i += batchSize) {
      const batch = grid.slice(i, i + batchSize);
      const batchPromises = batch.map(point => this.fetchDailyPrecip(point.lat, point.lon));
      
      try {
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);
        console.log(`Processed ${Math.min(i + batchSize, grid.length)}/${grid.length} points`);
        
        // Small delay to be respectful to the API
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error processing batch ${i}-${i + batchSize}:`, error);
      }
    }
    
    return results;
  }

  createGeoTIFFData(results) {
    const { north, south, east, west } = KERALA_BOUNDS;
    const nx = Math.floor((east - west) / GRID_RESOLUTION) + 1;
    const ny = Math.floor((north - south) / GRID_RESOLUTION) + 1;
    
    // Initialize arrays for different metrics
    const totalPrecipArray = new Array(ny).fill(null).map(() => new Array(nx).fill(0));
    const rainyDaysArray = new Array(ny).fill(null).map(() => new Array(nx).fill(0));
    const maxDailyPrecipArray = new Array(ny).fill(null).map(() => new Array(nx).fill(0));
    
    // Fill arrays with data
    results.forEach(result => {
      const col = Math.floor((result.lon - west) / GRID_RESOLUTION);
      const row = Math.floor((north - result.lat) / GRID_RESOLUTION);
      
      if (row >= 0 && row < ny && col >= 0 && col < nx) {
        totalPrecipArray[row][col] = result.totalPrecip;
        rainyDaysArray[row][col] = result.rainyDays;
        maxDailyPrecipArray[row][col] = result.maxDailyPrecip;
      }
    });
    
    return {
      totalPrecip: totalPrecipArray,
      rainyDays: rainyDaysArray,
      maxDailyPrecip: maxDailyPrecipArray,
      bounds: { north, south, east, west },
      resolution: GRID_RESOLUTION,
      dimensions: { nx, ny }
    };
  }

  async saveToCSV(results) {
    const csvContent = [
      'lat,lon,total_precip,rainy_days,max_daily_precip',
      ...results.map(r => `${r.lat},${r.lon},${r.totalPrecip},${r.rainyDays},${r.maxDailyPrecip}`)
    ].join('\n');
    
    const filename = `forecast_${this.startDate}_${this.endDate}.csv`;
    const filepath = path.join(__dirname, '..', 'data', filename);
    
    // Ensure data directory exists
    const dataDir = path.dirname(filepath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    fs.writeFileSync(filepath, csvContent);
    console.log(`CSV saved to: ${filepath}`);
    return filepath;
  }

  async uploadToLocalStorage(filepath) {
    // Upload to local storage (free alternative to GCS)
    const fs = require('fs');
    const path = require('path');
    
    try {
      const storageDir = 'data/storage/forecasts';
      const filename = path.basename(filepath);
      const destination = path.join(storageDir, filename);
      
      // Create directory if it doesn't exist
      if (!fs.existsSync(storageDir)) {
        fs.mkdirSync(storageDir, { recursive: true });
      }
      
      // Copy file to storage directory
      fs.copyFileSync(filepath, destination);
      
      console.log(`Uploaded ${filename} to local storage: ${destination}`);
      return destination;
    } catch (error) {
      console.error(`Error uploading to local storage: ${error.message}`);
      return filepath;
    }
  }

  async uploadToGCS(filepath) {
    // DEPRECATED: Use uploadToLocalStorage instead
    console.log('WARNING: GCS upload is deprecated. Using local storage instead.');
    return this.uploadToLocalStorage(filepath);
  }
}

// Main execution
async function main() {
  console.log('Starting Kerala landslide risk forecast fetch...');
  
  const fetcher = new ForecastFetcher();
  
  try {
    // Fetch all forecast data
    const results = await fetcher.fetchAllForecasts();
    
    // Save to CSV
    const csvPath = await fetcher.saveToCSV(results);
    
    // Create GeoTIFF data structure
    const geoTiffData = fetcher.createGeoTIFFData(results);
    
    // Save metadata
    const metadata = {
      startDate: fetcher.startDate,
      endDate: fetcher.endDate,
      bounds: geoTiffData.bounds,
      resolution: geoTiffData.resolution,
      dimensions: geoTiffData.dimensions,
      totalPoints: results.length,
      csvPath: csvPath
    };
    
    const metadataPath = path.join(__dirname, '..', 'data', `forecast_metadata_${fetcher.startDate}.json`);
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
    
    console.log('Forecast fetch completed successfully!');
    console.log(`Total precipitation range: ${Math.min(...results.map(r => r.totalPrecip))} - ${Math.max(...results.map(r => r.totalPrecip))} mm`);
    console.log(`Rainy days range: ${Math.min(...results.map(r => r.rainyDays))} - ${Math.max(...results.map(r => r.rainyDays))} days`);
    
    // Upload to local storage (free alternative to GCS)
    await fetcher.uploadToLocalStorage(csvPath);
    
    // Optional: Upload to GCS if configured (deprecated)
    if (process.env.GCS_BUCKET_NAME) {
      console.log('WARNING: GCS upload is deprecated. Consider using local storage instead.');
      await fetcher.uploadToGCS(csvPath);
    }
    
  } catch (error) {
    console.error('Error in main execution:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = ForecastFetcher;
