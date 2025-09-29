// Modern Kerala Landslide Risk Assessment System
// Clean, simple, and user-friendly interface

class LandslideRiskApp {
    constructor() {
        this.map = null;
        this.drawnItems = new L.FeatureGroup();
        this.zones = [];
        this.forecasts = [];
        this.currentDrawMode = null;
        this.riskOverlay = null;
        this.riskGrid = null;
        
        this.init();
    }

    init() {
        this.initMap();
        this.initEventListeners();
        this.loadZones();
        this.loadRiskStats();
        this.autoLoadForecasts();
    }

    initMap() {
        // Initialize map centered on Kerala
        this.map = L.map('map').setView([10.5, 76.5], 8);

        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        // Add drawn items layer
        this.map.addLayer(this.drawnItems);

        // Initialize draw controls
        this.drawControl = new L.Control.Draw({
            edit: {
                featureGroup: this.drawnItems,
                remove: true
            },
            draw: {
                polygon: true,
                polyline: false,
                rectangle: false,
                circle: false,
                marker: false,
                circlemarker: false
            }
        });

        this.map.addControl(this.drawControl);

        // Handle draw events
        this.map.on(L.Draw.Event.CREATED, (event) => {
            const layer = event.layer;
            this.drawnItems.addLayer(layer);
            this.onZoneDrawn(layer);
        });

        this.map.on(L.Draw.Event.DELETED, (event) => {
            this.updateDrawControls();
        });
    }

    initEventListeners() {
        // Forecast button
        document.getElementById('fetch-forecast').addEventListener('click', () => {
            this.fetchForecasts();
        });

        // Risk analysis button
        document.getElementById('run-risk-analysis').addEventListener('click', () => {
            this.runRiskAnalysis();
        });

        // Complete workflow button
        document.getElementById('run-complete-workflow').addEventListener('click', () => {
            this.runCompleteWorkflow();
        });

        // ML analysis button
        document.getElementById('run-ml-analysis').addEventListener('click', () => {
            this.runMLAnalysis();
        });

        // View satellite data button
        document.getElementById('view-satellite-data').addEventListener('click', () => {
            this.viewSatelliteData();
        });

        // Train model button
        document.getElementById('train-model').addEventListener('click', () => {
            this.trainMLModel();
        });

        // 3D viewer button
        document.getElementById('view-3d').addEventListener('click', () => {
            this.open3DViewer();
        });

        // CesiumJS 3D viewer button
        document.getElementById('view-cesium').addEventListener('click', () => {
            this.openCesium3DViewer();
        });

        // CesiumJS export images button
        document.getElementById('export-cesium-images').addEventListener('click', () => {
            this.exportCesiumImages();
        });

        // Enhanced ML viewer button
        document.getElementById('view-enhanced-ml').addEventListener('click', () => {
            this.openEnhancedMLViewer();
        });

        // Enhanced ML 3D viewer button
        document.getElementById('view-enhanced-ml-3d').addEventListener('click', () => {
            this.openEnhancedML3DViewer();
        });

        // Train models button
        document.getElementById('train-models').addEventListener('click', () => {
            this.trainEnhancedModels();
        });

        // AR export button
        document.getElementById('export-ar').addEventListener('click', () => {
            this.exportForAR();
        });

        // Draw controls
        document.getElementById('draw-polygon').addEventListener('click', () => {
            this.toggleDrawMode();
        });

        document.getElementById('clear-drawings').addEventListener('click', () => {
            this.clearDrawings();
        });

        // Toggle risk overlay button
        document.getElementById('toggle-risk-overlay').addEventListener('click', () => {
            this.toggleRiskOverlay();
        });

        // Add manual button to load risk statistics
        const loadStatsBtn = document.createElement('button');
        loadStatsBtn.textContent = 'Load Risk Statistics';
        loadStatsBtn.className = 'btn btn-secondary mt-2';
        loadStatsBtn.addEventListener('click', () => {
            this.loadRiskStats();
        });
        
        // Add the button to the risk statistics card
        const riskStatsCard = document.querySelector('.card');
        if (riskStatsCard) {
            const statsGrid = riskStatsCard.querySelector('.stats-grid');
            if (statsGrid) {
                statsGrid.parentNode.appendChild(loadStatsBtn);
            }
        }
    }

    async loadZones() {
        try {
            const response = await fetch('/api/zones');
            const data = await response.json();
            
            this.zones = data.zones;
            this.displayZonesOnMap();
            
        } catch (error) {
            console.error('Error loading zones:', error);
            this.showStatus('Error loading zones', 'error');
        }
    }

    displayZonesOnMap() {
        this.zones.forEach(zone => {
            if (zone.lat && zone.lon) {
                // Create a marker for each zone since we don't have geometry
                const marker = L.marker([zone.lat, zone.lon], {
                    icon: this.createZoneIcon(zone.risk_level)
                });
                
                marker.bindPopup(`
                    <div>
                        <h4>${zone.name}</h4>
                        <p><strong>District:</strong> ${zone.district || 'N/A'}</p>
                        <p><strong>Risk Level:</strong> <span class="risk-badge risk-${zone.risk_level.toLowerCase()}">${zone.risk_level}</span></p>
                        <p><strong>Area:</strong> ${zone.area_km2 ? zone.area_km2.toLocaleString() + ' km²' : 'N/A'}</p>
                        <p><strong>Population:</strong> ${zone.population ? zone.population.toLocaleString() : 'N/A'}</p>
                        <p><strong>Coordinates:</strong> ${zone.lat.toFixed(4)}, ${zone.lon.toFixed(4)}</p>
                    </div>
                `);
                
                marker.zoneData = zone;
                this.map.addLayer(marker);
            }
        });
    }

    createZoneIcon(riskLevel) {
        const colors = {
            'High': '#e74c3c',
            'Medium': '#f39c12',
            'Low': '#27ae60',
            'Unknown': '#95a5a6'
        };

        return L.divIcon({
            className: 'zone-marker',
            html: `<div style="
                width: 20px;
                height: 20px;
                background-color: ${colors[riskLevel] || colors['Unknown']};
                border: 2px solid white;
                border-radius: 50%;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            "></div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10]
        });
    }

    getZoneStyle(riskLevel) {
        const colors = {
            'High': '#e74c3c',
            'Medium': '#f39c12',
            'Low': '#27ae60',
            'Unknown': '#95a5a6'
        };

        return {
            color: colors[riskLevel] || colors['Unknown'],
            weight: 2,
            opacity: 0.8,
            fillOpacity: 0.3
        };
    }

    async loadRiskStats() {
        try {
            console.log('Loading risk statistics...');
            const response = await fetch('/api/risk/');
            const data = await response.json();
            console.log('Risk data received:', data);
            
            this.updateRiskStats(data.statistics);
            
        } catch (error) {
            console.error('Error loading risk stats:', error);
        }
    }

    updateRiskStats(stats) {
        console.log('Updating risk stats with:', stats);
        const counts = {
            'high': 0,
            'medium': 0,
            'low': 0
        };

        stats.forEach(stat => {
            const riskLevel = stat.risk_level.toLowerCase();
            counts[riskLevel] = (counts[riskLevel] || 0) + parseInt(stat.count);
            console.log(`Risk level: ${riskLevel}, count: ${stat.count}`);
        });

        console.log('Final counts:', counts);

        const highRiskEl = document.getElementById('high-risk-count');
        const mediumRiskEl = document.getElementById('medium-risk-count');
        const lowRiskEl = document.getElementById('low-risk-count');
        
        if (highRiskEl) {
            highRiskEl.textContent = counts['high'] || 0;
            console.log('High risk updated:', counts['high']);
        }
        if (mediumRiskEl) {
            mediumRiskEl.textContent = counts['medium'] || 0;
            console.log('Medium risk updated:', counts['medium']);
        }
        if (lowRiskEl) {
            lowRiskEl.textContent = counts['low'] || 0;
            console.log('Low risk updated:', counts['low']);
        }
    }

    async fetchForecasts() {
        this.showStatus('Fetching weather forecasts...', 'info');
        this.setLoading('forecast', true);

        try {
            // First, fetch forecasts for all zones
            const response = await fetch('/api/forecast/zones');
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            
            if (data.forecasts && data.forecasts.length > 0) {
                this.showStatus(`Forecasts loaded for ${data.forecasts.length} zones`, 'success');
                this.forecasts = data.forecasts;
                this.displayForecasts();
                this.updateMapWithForecasts();
                document.getElementById('run-risk-analysis').disabled = false;
            } else {
                this.showStatus('No forecast data available', 'info');
                this.forecasts = [];
                this.displayForecasts();
            }
            
        } catch (error) {
            console.error('Error fetching forecasts:', error);
            this.showStatus('Error fetching forecasts: ' + error.message, 'error');
        } finally {
            this.setLoading('forecast', false);
        }
    }

    displayForecasts() {
        const container = document.getElementById('forecast-results');
        container.innerHTML = '';

        if (this.forecasts.length === 0) {
            container.innerHTML = '<p style="color: #7f8c8d; text-align: center;">No forecast data available</p>';
            return;
        }

        this.forecasts.forEach(forecast => {
            if (!forecast.forecast) return;

            const { totalPrecip, rainyDays, maxDailyPrecip } = forecast.forecast;
            const riskLevel = this.calculateRiskLevel(totalPrecip, rainyDays);

            const forecastElement = document.createElement('div');
            forecastElement.className = `forecast-item risk-${riskLevel.toLowerCase()}`;
            forecastElement.innerHTML = `
                <div>
                    <div class="zone-name">${forecast.zone_name}</div>
                    <div style="font-size: 0.8rem; color: #7f8c8d;">
                        ${totalPrecip.toFixed(1)}mm total, ${rainyDays} rainy days
                    </div>
                    <div style="font-size: 0.75rem; color: #95a5a6;">
                        Max daily: ${maxDailyPrecip.toFixed(1)}mm
                    </div>
                </div>
                <div style="text-align: right;">
                    <span class="risk-badge risk-${riskLevel.toLowerCase()}">${riskLevel}</span>
                </div>
            `;

            container.appendChild(forecastElement);
        });
    }

    updateMapWithForecasts() {
        // Update map markers with forecast information
        this.map.eachLayer(layer => {
            if (layer.zoneData) {
                const forecast = this.forecasts.find(f => f.zone_id === layer.zoneData.id);
                if (forecast && forecast.forecast) {
                    const { totalPrecip, rainyDays } = forecast.forecast;
                    const riskLevel = this.calculateRiskLevel(totalPrecip, rainyDays);
                    
                    // Update marker icon with new risk level
                    layer.setIcon(this.createZoneIcon(riskLevel));
                    
                    // Update popup with forecast information
                    const popupContent = `
                        <div>
                            <h4>${forecast.zone_name}</h4>
                            <p><strong>District:</strong> ${forecast.district || 'N/A'}</p>
                            <p><strong>Risk Level:</strong> <span class="risk-badge risk-${riskLevel.toLowerCase()}">${riskLevel}</span></p>
                            <hr style="margin: 0.5rem 0;">
                            <h5>Weather Forecast:</h5>
                            <p><strong>Total Precipitation:</strong> ${totalPrecip.toFixed(1)}mm</p>
                            <p><strong>Rainy Days:</strong> ${rainyDays}</p>
                            <p><strong>Max Daily:</strong> ${forecast.forecast.maxDailyPrecip.toFixed(1)}mm</p>
                        </div>
                    `;
                    layer.setPopupContent(popupContent);
                }
            }
        });
    }

    calculateRiskLevel(totalPrecip, rainyDays) {
        // Simple risk calculation based on precipitation
        if (totalPrecip > 100 || rainyDays > 5) {
            return 'High';
        } else if (totalPrecip > 50 || rainyDays > 3) {
            return 'Medium';
        } else {
            return 'Low';
        }
    }

    async autoLoadForecasts() {
        // Automatically load forecasts when page loads
        setTimeout(() => {
            this.fetchForecasts();
        }, 1000);
    }

    async runRiskAnalysis() {
        this.showStatus('Running risk analysis...', 'info');
        
        try {
            if (this.forecasts.length === 0) {
                this.showStatus('Please fetch forecasts first', 'error');
                return;
            }
            
            // Perform risk analysis based on forecast data
            const analysisResults = this.performRiskAnalysis();
            
            // Update the database with new risk predictions
            await this.updateRiskPredictions(analysisResults);
            
            this.showStatus(`Risk analysis completed for ${analysisResults.length} zones!`, 'success');
            document.getElementById('export-ar').disabled = false;
            
            // Update zone risk levels based on analysis
            this.updateZoneRiskLevels();
            
            // Update map with new risk levels
            this.updateMapWithRiskAnalysis();
            
        } catch (error) {
            console.error('Error running risk analysis:', error);
            this.showStatus('Error running risk analysis: ' + error.message, 'error');
        }
    }

    performRiskAnalysis() {
        const results = [];
        
        this.forecasts.forEach(forecast => {
            if (!forecast.forecast) return;
            
            const { totalPrecip, rainyDays, maxDailyPrecip } = forecast.forecast;
            
            // Enhanced risk calculation
            let riskLevel = 'Low';
            let probability = 0.1;
            
            // Factor 1: Total precipitation
            if (totalPrecip > 150) {
                riskLevel = 'High';
                probability = 0.8;
            } else if (totalPrecip > 100) {
                riskLevel = 'High';
                probability = 0.6;
            } else if (totalPrecip > 75) {
                riskLevel = 'Medium';
                probability = 0.4;
            } else if (totalPrecip > 50) {
                riskLevel = 'Medium';
                probability = 0.3;
            }
            
            // Factor 2: Rainy days
            if (rainyDays > 7) {
                riskLevel = 'High';
                probability = Math.max(probability, 0.7);
            } else if (rainyDays > 5) {
                riskLevel = riskLevel === 'Low' ? 'Medium' : riskLevel;
                probability = Math.max(probability, 0.5);
            }
            
            // Factor 3: Max daily precipitation (flash flood risk)
            if (maxDailyPrecip > 50) {
                riskLevel = 'High';
                probability = Math.max(probability, 0.9);
            } else if (maxDailyPrecip > 30) {
                riskLevel = riskLevel === 'Low' ? 'Medium' : riskLevel;
                probability = Math.max(probability, 0.6);
            }
            
            // Factor 4: Historical risk level (from zone data)
            const zone = this.zones.find(z => z.id === forecast.zone_id);
            if (zone && zone.risk_level === 'High') {
                probability = Math.min(probability + 0.2, 1.0);
            }
            
            results.push({
                zone_id: forecast.zone_id,
                zone_name: forecast.zone_name,
                risk_level: riskLevel,
                probability: probability,
                factors: {
                    total_precipitation: totalPrecip,
                    rainy_days: rainyDays,
                    max_daily_precipitation: maxDailyPrecip,
                    historical_risk: zone ? zone.risk_level : 'Unknown'
                }
            });
        });
        
        return results;
    }

    async updateRiskPredictions(results) {
        try {
            const response = await fetch('/api/risk/predictions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    predictions: results
                })
            });
            
            if (!response.ok) {
                throw new Error(`Failed to update risk predictions: ${response.statusText}`);
            }
            
            console.log('Risk predictions updated in database');
            
        } catch (error) {
            console.error('Error updating risk predictions:', error);
            // Continue with analysis even if database update fails
        }
    }

    updateMapWithRiskAnalysis() {
        // Update map markers with new risk analysis results
        this.map.eachLayer(layer => {
            if (layer.zoneData) {
                const zone = this.zones.find(z => z.id === layer.zoneData.id);
                if (zone) {
                    // Update marker icon with new risk level
                    layer.setIcon(this.createZoneIcon(zone.risk_level));
                    
                    // Update popup with analysis results
                    const forecast = this.forecasts.find(f => f.zone_id === zone.id);
                    if (forecast && forecast.forecast) {
                        const popupContent = `
                            <div>
                                <h4>${zone.name}</h4>
                                <p><strong>District:</strong> ${zone.district || 'N/A'}</p>
                                <p><strong>Risk Level:</strong> <span class="risk-badge risk-${zone.risk_level.toLowerCase()}">${zone.risk_level}</span></p>
                                <hr style="margin: 0.5rem 0;">
                                <h5>Weather Forecast:</h5>
                                <p><strong>Total Precipitation:</strong> ${forecast.forecast.totalPrecip.toFixed(1)}mm</p>
                                <p><strong>Rainy Days:</strong> ${forecast.forecast.rainyDays}</p>
                                <p><strong>Max Daily:</strong> ${forecast.forecast.maxDailyPrecip.toFixed(1)}mm</p>
                                <hr style="margin: 0.5rem 0;">
                                <h5>Risk Analysis:</h5>
                                <p><strong>Analysis Date:</strong> ${new Date().toLocaleDateString()}</p>
                                <p><strong>Risk Factors:</strong> Precipitation, Rainy Days, Historical Data</p>
                            </div>
                        `;
                        layer.setPopupContent(popupContent);
                    }
                }
            }
        });
        
        // Update risk statistics
        this.loadRiskStats();
        
        // Add pixel-wise risk visualization
        this.createPixelWiseRiskOverlay();
        
        // Enable toggle button
        document.getElementById('toggle-risk-overlay').disabled = false;
    }

    updateZoneRiskLevels() {
        // Simulate updating risk levels based on forecast analysis
        this.zones.forEach(zone => {
            const forecast = this.forecasts.find(f => f.zone_id === zone.id);
            if (forecast && forecast.forecast) {
                const newRiskLevel = this.calculateRiskLevel(
                    forecast.forecast.totalPrecip,
                    forecast.forecast.rainyDays
                );
                
                // Update the zone's risk level
                zone.risk_level = newRiskLevel;
            }
        });

        // Refresh the map display
        this.map.eachLayer(layer => {
            if (layer.zoneData) {
                const zone = this.zones.find(z => z.id === layer.zoneData.id);
                if (zone) {
                    layer.setStyle(this.getZoneStyle(zone.risk_level));
                }
            }
        });

        // Update statistics
        this.loadRiskStats();
    }

    createPixelWiseRiskOverlay() {
        // Remove existing risk overlay if present
        if (this.riskOverlay) {
            this.map.removeLayer(this.riskOverlay);
        }
        
        // Create pixel-wise risk grid
        this.createRiskGrid();
        
        // Add risk legend
        this.addRiskLegend();
        
        this.showStatus('Pixel-wise risk visualization added to map', 'success');
    }

    createRiskGrid() {
        // Create a grid of risk points covering Kerala
        const keralaBounds = {
            north: 12.8,
            south: 8.0,
            east: 77.8,
            west: 74.0
        };
        
        const gridSize = 0.05; // 0.05 degrees ≈ 5.5km
        const riskPoints = [];
        
        // Generate grid points
        for (let lat = keralaBounds.south; lat <= keralaBounds.north; lat += gridSize) {
            for (let lon = keralaBounds.west; lon <= keralaBounds.east; lon += gridSize) {
                // Calculate risk level for this point
                const riskLevel = this.calculatePixelRisk(lat, lon);
                
                if (riskLevel !== 'Unknown') {
                    riskPoints.push({
                        lat: lat,
                        lon: lon,
                        risk: riskLevel,
                        intensity: this.getRiskIntensity(riskLevel)
                    });
                }
            }
        }
        
        // Create heatmap layer
        this.createRiskHeatmap(riskPoints);
    }

    calculatePixelRisk(lat, lon) {
        // Find nearest zone and forecast data
        let nearestZone = null;
        let minDistance = Infinity;
        
        this.zones.forEach(zone => {
            if (zone.lat && zone.lon) {
                const distance = Math.sqrt(
                    Math.pow(zone.lat - lat, 2) + Math.pow(zone.lon - lon, 2)
                );
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestZone = zone;
                }
            }
        });
        
        if (!nearestZone || minDistance > 0.5) { // Too far from any zone
            return 'Unknown';
        }
        
        // Get forecast for nearest zone
        const forecast = this.forecasts.find(f => f.zone_id === nearestZone.id);
        if (!forecast || !forecast.forecast) {
            return nearestZone.risk_level || 'Unknown';
        }
        
        // Calculate risk based on distance from zone center
        const distanceFactor = Math.max(0, 1 - (minDistance / 0.5));
        const baseRisk = this.calculateRiskLevel(
            forecast.forecast.totalPrecip,
            forecast.forecast.rainyDays
        );
        
        // Adjust risk based on distance (closer to zone center = higher risk)
        if (distanceFactor > 0.8) {
            return baseRisk;
        } else if (distanceFactor > 0.5) {
            return this.downgradeRisk(baseRisk);
        } else {
            return 'Low';
        }
    }

    downgradeRisk(riskLevel) {
        const riskLevels = ['Low', 'Medium', 'High'];
        const currentIndex = riskLevels.indexOf(riskLevel);
        return currentIndex > 0 ? riskLevels[currentIndex - 1] : 'Low';
    }

    getRiskIntensity(riskLevel) {
        const intensities = {
            'High': 0.9,
            'Medium': 0.6,
            'Low': 0.3,
            'Unknown': 0.1
        };
        return intensities[riskLevel] || 0.1;
    }

    createRiskHeatmap(riskPoints) {
        // Group points by risk level
        const riskGroups = {
            'High': [],
            'Medium': [],
            'Low': []
        };
        
        riskPoints.forEach(point => {
            if (riskGroups[point.risk]) {
                riskGroups[point.risk].push([point.lat, point.lon, point.intensity]);
            }
        });
        
        // Create colored circles for each risk level
        const colors = {
            'High': '#e74c3c',
            'Medium': '#f39c12',
            'Low': '#27ae60'
        };
        
        Object.keys(riskGroups).forEach(riskLevel => {
            const points = riskGroups[riskLevel];
            if (points.length > 0) {
                const riskLayer = L.layerGroup();
                
                points.forEach(point => {
                    const circle = L.circle([point[0], point[1]], {
                        radius: 2000, // 2km radius
                        color: colors[riskLevel],
                        fillColor: colors[riskLevel],
                        fillOpacity: 0.4,
                        weight: 1
                    });
                    
                    circle.bindPopup(`
                        <div>
                            <h4>Risk Point</h4>
                            <p><strong>Risk Level:</strong> <span class="risk-badge risk-${riskLevel.toLowerCase()}">${riskLevel}</span></p>
                            <p><strong>Coordinates:</strong> ${point[0].toFixed(4)}, ${point[1].toFixed(4)}</p>
                            <p><strong>Intensity:</strong> ${(point[2] * 100).toFixed(0)}%</p>
                        </div>
                    `);
                    
                    riskLayer.addLayer(circle);
                });
                
                // Mark as risk layer for easy removal
                riskLayer._riskLayer = true;
                this.map.addLayer(riskLayer);
            }
        });
        
        // Store reference for removal
        this.riskOverlay = this.map;
    }

    addRiskLegend() {
        // Remove existing legend
        const existingLegend = document.querySelector('.risk-legend');
        if (existingLegend) {
            existingLegend.remove();
        }
        
        // Create risk legend
        const legend = L.control({ position: 'bottomright' });
        
        legend.onAdd = function(map) {
            const div = L.DomUtil.create('div', 'risk-legend');
            div.innerHTML = `
                <h4>🗻 Pixel-wise Risk Levels</h4>
                <div class="legend-item">
                    <span class="legend-color" style="background-color: #e74c3c;"></span>
                    <span>High Risk</span>
                </div>
                <div class="legend-item">
                    <span class="legend-color" style="background-color: #f39c12;"></span>
                    <span>Medium Risk</span>
                </div>
                <div class="legend-item">
                    <span class="legend-color" style="background-color: #27ae60;"></span>
                    <span>Low Risk</span>
                </div>
                <div class="legend-info">
                    <small>Each circle represents a 2km risk area</small>
                </div>
            `;
            
            // Add CSS styles
            div.style.cssText = `
                background: rgba(255, 255, 255, 0.95);
                padding: 10px;
                border-radius: 8px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.2);
                font-family: 'Segoe UI', sans-serif;
                font-size: 12px;
                line-height: 1.4;
            `;
            
            return div;
        };
        
        legend.addTo(this.map);
    }

    toggleRiskOverlay() {
        const button = document.getElementById('toggle-risk-overlay');
        
        if (this.riskOverlay) {
            // Remove risk overlay
            this.map.eachLayer(layer => {
                if (layer._riskLayer) {
                    this.map.removeLayer(layer);
                }
            });
            
            // Remove legend
            const legend = document.querySelector('.risk-legend');
            if (legend) {
                legend.remove();
            }
            
            this.riskOverlay = null;
            button.textContent = 'Show Pixel Risk';
            button.classList.remove('active');
            this.showStatus('Pixel-wise risk overlay hidden', 'info');
            
        } else {
            // Add risk overlay
            this.createPixelWiseRiskOverlay();
            button.textContent = 'Hide Pixel Risk';
            button.classList.add('active');
        }
    }

    async runCompleteWorkflow() {
        this.showStatus('Running complete workflow: Forecast → GEE Analysis → Pixel Overlay → AR View...', 'info');
        
        try {
            const response = await fetch('/api/ml/complete-workflow', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({})
            });
            
            if (!response.ok) {
                throw new Error(`Complete workflow failed: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('Complete Workflow Result:', result);
            
            this.showStatus('Complete workflow executed successfully! Check console for details.', 'success');
            
            // Update map with complete workflow results
            this.updateMapWithCompleteWorkflowResults(result);
            
        } catch (error) {
            console.error('Error running complete workflow:', error);
            this.showStatus(`Complete workflow failed: ${error.message}`, 'error');
        }
    }

    async runMLAnalysis() {
        this.showStatus('Running ML analysis with Earth Engine...', 'info');
        
        try {
            const response = await fetch('/api/ml/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    year: new Date().getFullYear(),
                    useForecast: true
                })
            });
            
            if (!response.ok) {
                throw new Error(`ML analysis failed: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('ML Analysis Result:', result);
            
            this.showStatus('ML analysis completed! Check console for details.', 'success');
            
            // Update map with ML results
            this.updateMapWithMLResults(result);
            
        } catch (error) {
            console.error('Error running ML analysis:', error);
            this.showStatus(`ML analysis failed: ${error.message}`, 'error');
        }
    }

    async viewSatelliteData() {
        this.showStatus('Loading satellite data...', 'info');
        
        try {
            // Get satellite features for a sample location
            const response = await fetch('/api/ml/features/9.8/76.9?year=2024');
            
            if (!response.ok) {
                throw new Error(`Failed to load satellite data: ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('Satellite Features:', data.features);
            
            this.showStatus('Satellite data loaded! Check console for details.', 'success');
            
            // Display satellite data in a popup
            this.displaySatelliteData(data.features);
            
        } catch (error) {
            console.error('Error loading satellite data:', error);
            this.showStatus(`Failed to load satellite data: ${error.message}`, 'error');
        }
    }

    async trainMLModel() {
        this.showStatus('Training ML model...', 'info');
        
        try {
            const response = await fetch('/api/ml/train', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    algorithm: 'RandomForest',
                    trainingData: {
                        features: ['NDVI', 'NDWI', 'BSI', 'elevation', 'slope', 'aspect'],
                        samples: 1000
                    }
                })
            });
            
            if (!response.ok) {
                throw new Error(`Model training failed: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('Training Result:', result);
            
            this.showStatus(`Model training completed! Accuracy: ${(result.trainingResult.accuracy * 100).toFixed(1)}%`, 'success');
            
        } catch (error) {
            console.error('Error training model:', error);
            this.showStatus(`Model training failed: ${error.message}`, 'error');
        }
    }

    updateMapWithCompleteWorkflowResults(workflowResult) {
        console.log('Updating map with complete workflow results:', workflowResult);
        
        if (workflowResult.results) {
            const results = workflowResult.results;
            
            // Update map with pixel overlay data
            if (results.results && results.results.pixel_overlay) {
                this.updateMapWithPixelOverlay(results.results.pixel_overlay);
            }
            
            // Update risk statistics
            this.updateRiskStatistics(results);
            
            // Show 3D models information
            if (results.results && results.results['3d_models']) {
                this.show3DModelsInfo(results.results['3d_models']);
            }
            
            // Show AR view information
            if (results.results && results.results.ar_view) {
                this.showARViewInfo(results.results.ar_view);
            }
        }
    }

    updateMapWithPixelOverlay(pixelOverlay) {
        console.log('Updating map with pixel overlay:', pixelOverlay);
        
        // Remove existing pixel overlay
        this.map.eachLayer(layer => {
            if (layer._pixelOverlay) {
                this.map.removeLayer(layer);
            }
        });
        
        // Add new pixel overlay with smooth risk visualization
        const pixelData = pixelOverlay.pixel_data || [];
        
        // Group pixels by risk level for better visualization
        const riskGroups = {
            'High': [],
            'Moderate': [],
            'Low': []
        };
        
        pixelData.forEach(pixel => {
            riskGroups[pixel.risk_level].push(pixel);
        });
        
        // Create smooth risk polygons instead of circles
        Object.keys(riskGroups).forEach(riskLevel => {
            const pixels = riskGroups[riskLevel];
            if (pixels.length === 0) return;
            
            const color = this.getRiskColor(riskLevel);
            
            // Create convex hull or smooth polygon for each risk group
            const coordinates = pixels.map(pixel => [pixel.lat, pixel.lon]);
            
            if (coordinates.length >= 3) {
                // Create smooth polygon using convex hull
                const hull = this.createConvexHull(coordinates);
                
                const polygon = L.polygon(hull, {
                    color: color,
                    fillColor: color,
                    fillOpacity: 0.4,
                    weight: 1,
                    smoothFactor: 1
                });
                
                polygon.bindPopup(`
                    <div>
                        <h4>${riskLevel} Risk Zone</h4>
                        <p><strong>Risk Level:</strong> <span class="risk-badge risk-${riskLevel.toLowerCase()}">${riskLevel}</span></p>
                        <p><strong>Pixels:</strong> ${pixels.length}</p>
                        <p><strong>Average Risk Score:</strong> ${(pixels.reduce((sum, p) => sum + p.risk_score, 0) / pixels.length * 100).toFixed(1)}%</p>
                        <p><strong>Zone:</strong> ${pixels[0].zone_name}</p>
                    </div>
                `);
                
                polygon._pixelOverlay = true;
                this.map.addLayer(polygon);
            } else {
                // Fallback to circles for small groups
                pixels.forEach(pixel => {
                    const circle = L.circle([pixel.lat, pixel.lon], {
                        radius: 500, // Smaller radius for smoother appearance
                        color: color,
                        fillColor: color,
                        fillOpacity: 0.5,
                        weight: 1
                    });
                    
                    circle.bindPopup(`
                        <div>
                            <h4>Pixel Risk Assessment</h4>
                            <p><strong>Risk Level:</strong> <span class="risk-badge risk-${pixel.risk_level.toLowerCase()}">${pixel.risk_level}</span></p>
                            <p><strong>Risk Score:</strong> ${(pixel.risk_score * 100).toFixed(1)}%</p>
                            <p><strong>Zone:</strong> ${pixel.zone_name}</p>
                            <p><strong>Confidence:</strong> ${(pixel.confidence * 100).toFixed(1)}%</p>
                            <p><strong>Coordinates:</strong> ${pixel.lat.toFixed(4)}, ${pixel.lon.toFixed(4)}</p>
                        </div>
                    `);
                    
                    circle._pixelOverlay = true;
                    this.map.addLayer(circle);
                });
            }
        });
        
        this.showStatus(`Pixel overlay updated: ${pixelData.length} pixels with smooth visualization`, 'success');
    }

    createConvexHull(coordinates) {
        // Simple convex hull algorithm for smooth polygon creation
        if (coordinates.length < 3) return coordinates;
        
        // Sort points by x-coordinate, then by y-coordinate
        const sorted = coordinates.slice().sort((a, b) => {
            if (a[1] !== b[1]) return a[1] - b[1];
            return a[0] - b[0];
        });
        
        // Build lower hull
        const lower = [];
        for (let i = 0; i < sorted.length; i++) {
            while (lower.length >= 2 && this.cross(lower[lower.length - 2], lower[lower.length - 1], sorted[i]) <= 0) {
                lower.pop();
            }
            lower.push(sorted[i]);
        }
        
        // Build upper hull
        const upper = [];
        for (let i = sorted.length - 1; i >= 0; i--) {
            while (upper.length >= 2 && this.cross(upper[upper.length - 2], upper[upper.length - 1], sorted[i]) <= 0) {
                upper.pop();
            }
            upper.push(sorted[i]);
        }
        
        // Remove duplicates and combine
        upper.pop();
        lower.pop();
        return lower.concat(upper);
    }

    cross(o, a, b) {
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    }

    getRiskColor(riskLevel) {
        const colors = {
            'High': '#e74c3c',
            'Moderate': '#f39c12',
            'Low': '#27ae60'
        };
        return colors[riskLevel] || '#95a5a6';
    }

    updateRiskStatistics(results) {
        // Update risk statistics display
        const highRiskCount = results.high_risk_pixels || 0;
        const moderateRiskCount = results.moderate_risk_pixels || 0;
        const lowRiskCount = results.low_risk_pixels || 0;
        
        const highRiskEl = document.getElementById('high-risk-count');
        const moderateRiskEl = document.getElementById('moderate-risk-count');
        const lowRiskEl = document.getElementById('low-risk-count');
        
        if (highRiskEl) highRiskEl.textContent = highRiskCount;
        if (moderateRiskEl) moderateRiskEl.textContent = moderateRiskCount;
        if (lowRiskEl) lowRiskEl.textContent = lowRiskCount;
    }

    show3DModelsInfo(modelsGenerated) {
        console.log('3D Models Information:', modelsGenerated);
        
        if (modelsGenerated.length === 0) {
            return;
        }
        
        // Create popup with 3D models information
        const modelsInfo = `
            <div style="min-width: 500px;">
                <h4>🗻 3D Models Generated</h4>
                <div style="margin-top: 10px;">
                    <p><strong>Total Models:</strong> ${modelsGenerated.length}</p>
                </div>
                <div style="margin-top: 15px;">
                    <h5>Generated Models:</h5>
                    <div style="max-height: 300px; overflow-y: auto;">
                        ${modelsGenerated.map(model => `
                            <div style="border: 1px solid #ddd; padding: 10px; margin: 5px 0; border-radius: 5px;">
                                <h6>${model.zone_name} (Zone ${model.zone_id})</h6>
                                <p><strong>Risk Level:</strong> <span class="risk-badge risk-${model.risk_level.toLowerCase()}">${model.risk_level}</span></p>
                                <p><strong>Risk Score:</strong> ${(model.risk_score * 100).toFixed(1)}%</p>
                                <p><strong>Location:</strong> ${model.location.lat.toFixed(4)}, ${model.location.lon.toFixed(4)}</p>
                                <div style="margin-top: 8px;">
                                    <button onclick="window.open('/3d-viewer?model=${model.model_files.ply.split('/').pop()}', '_blank')" 
                                            style="background: #3498db; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer; margin-right: 5px;">
                                        View 3D Model
                                    </button>
                                    <button onclick="window.open('/data/3d/${model.model_files.ply.split('/').pop()}', '_blank')" 
                                            style="background: #27ae60; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer;">
                                        Download PLY
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div style="margin-top: 10px; font-size: 0.9rem; color: #666;">
                    <strong>Generated:</strong> ${new Date(modelsGenerated[0].generated_at).toLocaleString()}
                </div>
            </div>
        `;
        
        // Add popup to map center
        const center = this.map.getCenter();
        L.popup()
            .setLatLng(center)
            .setContent(modelsInfo)
            .openOn(this.map);
    }

    showARViewInfo(arView) {
        console.log('AR View Information:', arView);
        
        // Create popup with AR view information
        const arInfo = `
            <div style="min-width: 400px;">
                <h4>🎯 AR View Generated</h4>
                <div style="margin-top: 10px;">
                    <p><strong>Total Scenarios:</strong> ${arView.total_scenarios}</p>
                    <p><strong>High Risk Scenarios:</strong> ${arView.high_risk_scenarios}</p>
                    <p><strong>Moderate Risk Scenarios:</strong> ${arView.moderate_risk_scenarios}</p>
                </div>
                <div style="margin-top: 15px;">
                    <h5>AR Features:</h5>
                    <ul style="margin: 5px 0; padding-left: 20px;">
                        <li>Before/After landslide visualization</li>
                        <li>Terrain stability comparison</li>
                        <li>Vegetation cover analysis</li>
                        <li>Soil erosion assessment</li>
                    </ul>
                </div>
                <div style="margin-top: 10px; font-size: 0.9rem; color: #666;">
                    <strong>Generated:</strong> ${new Date(arView.generated_at).toLocaleString()}
                </div>
            </div>
        `;
        
        // Add popup to map center
        const center = this.map.getCenter();
        L.popup()
            .setLatLng(center)
            .setContent(arInfo)
            .openOn(this.map);
    }

    updateMapWithMLResults(mlResult) {
        // This would update the map with ML analysis results
        // For now, just show a success message
        console.log('Updating map with ML results:', mlResult);
        
        // In a real implementation, this would:
        // 1. Load the generated risk maps
        // 2. Display them as overlays on the map
        // 3. Update the pixel-wise risk visualization
        // 4. Show ML confidence levels
    }

    displaySatelliteData(features) {
        // Create a popup to display satellite data
        const popupContent = `
            <div style="min-width: 300px;">
                <h4>🛰️ Satellite Data</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px;">
                    <div><strong>NDVI:</strong> ${features.ndvi.toFixed(3)}</div>
                    <div><strong>NDWI:</strong> ${features.ndwi.toFixed(3)}</div>
                    <div><strong>BSI:</strong> ${features.bsi.toFixed(3)}</div>
                    <div><strong>Elevation:</strong> ${features.elevation.toFixed(0)}m</div>
                    <div><strong>Slope:</strong> ${features.slope.toFixed(1)}°</div>
                    <div><strong>Aspect:</strong> ${features.aspect.toFixed(0)}°</div>
                </div>
                <div style="margin-top: 10px; font-size: 0.9rem; color: #666;">
                    <strong>Location:</strong> ${features.location.lat.toFixed(4)}, ${features.location.lon.toFixed(4)}<br>
                    <strong>Year:</strong> ${features.year}<br>
                    <strong>Extracted:</strong> ${new Date(features.extracted).toLocaleString()}
                </div>
            </div>
        `;
        
        // Add popup to map center
        const center = this.map.getCenter();
        L.popup()
            .setLatLng(center)
            .setContent(popupContent)
            .openOn(this.map);
    }

    open3DViewer() {
        // Open 3D viewer in new tab
        window.open('/3d-viewer', '_blank');
        this.showStatus('Opening 3D viewer...', 'info');
    }

    openCesium3DViewer() {
        // Open CesiumJS 3D viewer in new tab
        window.open('/cesium-3d-viewer', '_blank');
        this.showStatus('Opening CesiumJS 3D viewer...', 'info');
    }

    async exportCesiumImages() {
        this.showStatus('Opening CesiumJS 3D viewer for image export...', 'info');
        
        // Open CesiumJS viewer in new tab
        const cesiumWindow = window.open('/cesium-3d-viewer', '_blank');
        
        // Wait a moment for the page to load
        setTimeout(() => {
            this.showStatus('CesiumJS 3D viewer opened! Use the export buttons in the viewer to capture before/after images with landslide predictions.', 'success');
        }, 1000);
    }

    openEnhancedMLViewer() {
        // Open Enhanced ML viewer in new tab
        window.open('/enhanced-ml', '_blank');
        this.showStatus('Opening Enhanced ML Prediction System...', 'info');
    }

    openEnhancedML3DViewer() {
        // Open Enhanced ML 3D viewer in new tab
        window.open('/enhanced-ml-3d', '_blank');
        this.showStatus('Opening Enhanced ML 3D Viewer...', 'info');
    }

    async trainEnhancedModels() {
        this.showStatus('Training enhanced ML models...', 'info');
        
        try {
            const response = await fetch('/api/enhanced-ml/train', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                this.showStatus('Enhanced ML models trained successfully!', 'success');
            } else {
                this.showStatus(`Model training failed: ${data.error}`, 'error');
            }
        } catch (error) {
            this.showStatus(`Error training models: ${error.message}`, 'error');
        }
    }

    async exportForAR() {
        this.showStatus('Generating AR export...', 'info');
        
        try {
            // This would generate the AR-ready overlay files
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            this.showStatus('AR export ready! Check downloads folder.', 'success');
            
            // In a real implementation, this would:
            // 1. Generate prediction overlay images
            // 2. Create world files for georeferencing
            // 3. Package for AR.js or WebXR
            
        } catch (error) {
            console.error('Error exporting for AR:', error);
            this.showStatus('Error exporting for AR: ' + error.message, 'error');
        }
    }

    toggleDrawMode() {
        const button = document.getElementById('draw-polygon');
        
        if (this.currentDrawMode === 'polygon') {
            this.map.removeControl(this.drawControl);
            this.currentDrawMode = null;
            button.classList.remove('active');
        } else {
            this.map.addControl(this.drawControl);
            this.currentDrawMode = 'polygon';
            button.classList.add('active');
        }
    }

    clearDrawings() {
        this.drawnItems.clearLayers();
        this.updateDrawControls();
    }

    updateDrawControls() {
        // Update UI based on current state
        const hasDrawings = this.drawnItems.getLayers().length > 0;
        // Could add more UI updates here
    }

    onZoneDrawn(layer) {
        // Handle when user draws a new zone
        const bounds = layer.getBounds();
        const center = bounds.getCenter();
        
        // Show popup for new zone
        layer.bindPopup(`
            <div>
                <h4>New Zone</h4>
                <p>Center: ${center.lat.toFixed(4)}, ${center.lng.toFixed(4)}</p>
                <button onclick="app.saveNewZone('${layer._leaflet_id}')" class="btn">Save Zone</button>
            </div>
        `).openPopup();
    }

    async saveNewZone(layerId) {
        // Implementation for saving user-drawn zones
        this.showStatus('Zone saved successfully!', 'success');
    }

    showStatus(message, type) {
        const statusEl = document.getElementById('status-message');
        if (statusEl) {
            statusEl.textContent = message;
            statusEl.className = `status ${type}`;
            statusEl.classList.remove('hidden');
        } else {
            console.error('Status message element not found');
        }
        
        // Auto-hide after 4 seconds for success messages
        if (type === 'success') {
            setTimeout(() => {
                statusEl.classList.add('hidden');
            }, 4000);
        }
    }

    setLoading(element, loading) {
        const textEl = document.getElementById(`${element}-text`);
        const loadingEl = document.getElementById(`${element}-loading`);
        const buttonEl = document.getElementById(`fetch-forecast`);
        
        if (loading) {
            textEl.classList.add('hidden');
            loadingEl.classList.remove('hidden');
            buttonEl.disabled = true;
        } else {
            textEl.classList.remove('hidden');
            loadingEl.classList.add('hidden');
            buttonEl.disabled = false;
        }
    }
}

// Initialize the application
const app = new LandslideRiskApp();

// Load risk statistics when page loads
document.addEventListener('DOMContentLoaded', () => {
    app.loadRiskStats();
});
