/**
 * TacticalOverlays - Military C2 Tactical Overlay System
 * Provides MGRS grids, range rings, compass, NATO markers, and tactical elements
 * Works with Leaflet.js 1.7.1+
 */

class TacticalOverlays {
    constructor(map) {
        this.map = map;
        this.overlays = {};
        this.centerPoint = [0, 0];
        this.rangeRings = null;
        this.mgrsGrid = null;
        this.compassControl = null;
        this.tacticalMarkers = [];
        this.tacticalLines = null;
        this.targetMarker = null;
        this.settings = {
            gridColor: '#00ff4133',
            gridLabelColor: '#00ff41',
            ringColor: '#00ff41',
            ringDashArray: '5, 5',
            compassSize: 100,
            mapDarken: true
        };
    }

    /**
     * Initialize all tactical overlays
     */
    init() {
        this.initMapStyle();
        this.initMGRSGrid();
        this.initRangeRings();
        this.initCompass();
        this.initTacticalLines();
        this.initTargetMarker();
        this.setupMapCursor();
    }

    /**
     * Apply dark mode styling to map
     */
    initMapStyle() {
        // Create a dark overlay for the map tiles
        const mapContainer = this.map.getContainer();
        if (mapContainer) {
            mapContainer.style.filter = 'brightness(0.8) contrast(1.2)';
        }

        // Set crosshair cursor
        this.setupMapCursor();

        // Overlay with dark semi-transparent background
        const darkOverlay = L.rectangle(
            [[-90, -180], [90, 180]],
            {
                color: '#000000',
                weight: 0,
                fillColor: '#000000',
                fillOpacity: 0.1,
                interactive: false,
                pane: 'tilePane'
            }
        ).addTo(this.map);

        this.overlays.mapStyle = darkOverlay;
    }

    /**
     * Setup crosshair cursor on map
     */
    setupMapCursor() {
        const mapContainer = this.map.getContainer();
        mapContainer.style.cursor = 'crosshair';
    }

    /**
     * Initialize MGRS/UTM Grid Overlay
     */
    initMGRSGrid() {
        this.mgrsGrid = L.layerGroup();

        // Add grid on zoom change
        this.map.on('zoomend moveend', () => this.updateMGRSGrid());

        // Initial grid draw
        this.updateMGRSGrid();

        this.mgrsGrid.addTo(this.map);
        this.overlays.mgrsGrid = this.mgrsGrid;
    }

    /**
     * Update MGRS grid based on zoom level
     */
    updateMGRSGrid() {
        this.mgrsGrid.clearLayers();

        const zoom = this.map.getZoom();
        const bounds = this.map.getBounds();

        // Determine grid spacing based on zoom level
        let gridSpacing;
        if (zoom < 4) gridSpacing = 10;
        else if (zoom < 7) gridSpacing = 5;
        else if (zoom < 10) gridSpacing = 1;
        else if (zoom < 13) gridSpacing = 0.5;
        else gridSpacing = 0.1;

        // Draw vertical lines
        const westLng = Math.floor(bounds.getWest() / gridSpacing) * gridSpacing;
        const eastLng = Math.ceil(bounds.getEast() / gridSpacing) * gridSpacing;

        for (let lng = westLng; lng <= eastLng; lng += gridSpacing) {
            const latlngs = [
                [bounds.getNorth(), lng],
                [bounds.getSouth(), lng]
            ];

            const line = L.polyline(latlngs, {
                color: this.settings.gridColor,
                weight: 1,
                dashArray: '2, 2',
                opacity: 0.5,
                interactive: false,
                pane: 'overlayPane'
            });

            this.mgrsGrid.addLayer(line);

            // Add longitude label at top
            if (zoom > 6) {
                const label = L.marker([bounds.getNorth() * 0.99, lng], {
                    icon: L.divIcon({
                        className: 'grid-label',
                        html: `<div style="color: ${this.settings.gridLabelColor}; font-size: 10px; font-weight: bold;">${lng.toFixed(1)}°</div>`,
                        iconSize: [30, 15],
                        iconAnchor: [15, 8]
                    }),
                    interactive: false,
                    pane: 'markerPane'
                });
                this.mgrsGrid.addLayer(label);
            }
        }

        // Draw horizontal lines
        const southLat = Math.floor(bounds.getSouth() / gridSpacing) * gridSpacing;
        const northLat = Math.ceil(bounds.getNorth() / gridSpacing) * gridSpacing;

        for (let lat = southLat; lat <= northLat; lat += gridSpacing) {
            const latlngs = [
                [lat, bounds.getWest()],
                [lat, bounds.getEast()]
            ];

            const line = L.polyline(latlngs, {
                color: this.settings.gridColor,
                weight: 1,
                dashArray: '2, 2',
                opacity: 0.5,
                interactive: false,
                pane: 'overlayPane'
            });

            this.mgrsGrid.addLayer(line);

            // Add latitude label on left
            if (zoom > 6) {
                const label = L.marker([lat, bounds.getWest() * 1.01], {
                    icon: L.divIcon({
                        className: 'grid-label',
                        html: `<div style="color: ${this.settings.gridLabelColor}; font-size: 10px; font-weight: bold;">${lat.toFixed(1)}°</div>`,
                        iconSize: [30, 15],
                        iconAnchor: [15, 8]
                    }),
                    interactive: false,
                    pane: 'markerPane'
                });
                this.mgrsGrid.addLayer(label);
            }
        }
    }

    /**
     * Initialize Range Rings at standard military distances
     */
    initRangeRings() {
        this.rangeRings = L.layerGroup();
        const distances = [1, 5, 10, 25, 50]; // kilometers

        distances.forEach((km) => {
            // Convert km to meters, then to map units
            const radiusMeters = km * 1000;
            const radiusLatOffset = radiusMeters / 111320; // 1 degree latitude ≈ 111.32 km

            // Draw circle
            const circle = L.circle(this.centerPoint, {
                radius: radiusMeters,
                color: this.settings.ringColor,
                weight: 1,
                dashArray: this.settings.ringDashArray,
                opacity: 0.6,
                fill: false,
                interactive: false,
                pane: 'overlayPane'
            });

            this.rangeRings.addLayer(circle);

            // Add distance label
            const labelPoint = [
                this.centerPoint[0] + radiusLatOffset,
                this.centerPoint[1]
            ];

            const label = L.marker(labelPoint, {
                icon: L.divIcon({
                    className: 'range-label',
                    html: `<div style="background: rgba(0, 20, 0, 0.7); color: ${this.settings.ringColor}; padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: bold; white-space: nowrap;">${km}km</div>`,
                    iconSize: [40, 20],
                    iconAnchor: [20, 10]
                }),
                interactive: false,
                pane: 'markerPane'
            });

            this.rangeRings.addLayer(label);
        });

        this.rangeRings.addTo(this.map);
        this.overlays.rangeRings = this.rangeRings;
    }

    /**
     * Update center point of range rings
     */
    updateRangeRingsCenter(lat, lon) {
        this.centerPoint = [lat, lon];

        if (this.rangeRings) {
            this.map.removeLayer(this.rangeRings);
        }

        this.initRangeRings();
    }

    /**
     * Initialize Compass/North Indicator
     */
    initCompass() {
        const CompassControl = L.Control.extend({
            options: {
                position: 'topright'
            },

            onAdd: (map) => {
                const container = L.DomUtil.create('div', 'compass-control');
                container.style.width = this.settings.compassSize + 'px';
                container.style.height = this.settings.compassSize + 'px';
                container.style.background = 'rgba(0, 0, 0, 0.6)';
                container.style.borderRadius = '50%';
                container.style.border = '2px solid #00ff41';
                container.style.position = 'relative';
                container.style.margin = '10px';
                container.style.cursor = 'pointer';
                container.style.display = 'flex';
                container.style.alignItems = 'center';
                container.style.justifyContent = 'center';

                // SVG compass rose
                const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                svg.setAttribute('width', this.settings.compassSize);
                svg.setAttribute('height', this.settings.compassSize);
                svg.setAttribute('viewBox', `0 0 ${this.settings.compassSize} ${this.settings.compassSize}`);

                const size = this.settings.compassSize;
                const center = size / 2;
                const radius = size / 2 - 10;

                // Outer circle
                const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                circle.setAttribute('cx', center);
                circle.setAttribute('cy', center);
                circle.setAttribute('r', radius);
                circle.setAttribute('fill', 'none');
                circle.setAttribute('stroke', '#00ff41');
                circle.setAttribute('stroke-width', '1');
                svg.appendChild(circle);

                // Cardinal directions
                const directions = [
                    { label: 'N', angle: 0 },
                    { label: 'E', angle: 90 },
                    { label: 'S', angle: 180 },
                    { label: 'W', angle: 270 }
                ];

                directions.forEach((dir) => {
                    const rad = (dir.angle * Math.PI) / 180;
                    const x = center + Math.sin(rad) * radius * 0.75;
                    const y = center - Math.cos(rad) * radius * 0.75;

                    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                    text.setAttribute('x', x);
                    text.setAttribute('y', y);
                    text.setAttribute('text-anchor', 'middle');
                    text.setAttribute('dominant-baseline', 'central');
                    text.setAttribute('fill', '#00ff41');
                    text.setAttribute('font-size', '16');
                    text.setAttribute('font-weight', 'bold');
                    text.textContent = dir.label;
                    svg.appendChild(text);

                    // Direction markers (tick marks)
                    const x1 = center + Math.sin(rad) * radius;
                    const y1 = center - Math.cos(rad) * radius;
                    const x2 = center + Math.sin(rad) * (radius - 8);
                    const y2 = center - Math.cos(rad) * (radius - 8);

                    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                    line.setAttribute('x1', x1);
                    line.setAttribute('y1', y1);
                    line.setAttribute('x2', x2);
                    line.setAttribute('y2', y2);
                    line.setAttribute('stroke', '#00ff41');
                    line.setAttribute('stroke-width', '2');
                    svg.appendChild(line);
                });

                // Center dot
                const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                dot.setAttribute('cx', center);
                dot.setAttribute('cy', center);
                dot.setAttribute('r', '3');
                dot.setAttribute('fill', '#00ff41');
                svg.appendChild(dot);

                // North pointer
                const northPointer = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
                northPointer.setAttribute('points', `${center},${center - radius * 0.5} ${center - 4},${center - radius * 0.3} ${center + 4},${center - radius * 0.3}`);
                northPointer.setAttribute('fill', '#00ff41');
                svg.appendChild(northPointer);

                container.appendChild(svg);

                // Reset map bearing on click
                L.DomEvent.on(container, 'click', () => {
                    map.setBearing(0);
                });

                return container;
            }
        });

        this.compassControl = new CompassControl();
        this.compassControl.addTo(this.map);
        this.overlays.compass = this.compassControl;
    }

    /**
     * Add a NATO unit marker
     * @param {number} lat - Latitude
     * @param {number} lon - Longitude
     * @param {string} type - 'infantry', 'armor', 'air', 'naval'
     * @param {string} status - 'friendly', 'hostile', 'neutral', 'unknown'
     * @param {string} label - Unit designation label
     */
    addTacticalMarker(lat, lon, type, status, label) {
        const statusColors = {
            friendly: '#0033ff',
            hostile: '#ff0000',
            neutral: '#00aa00',
            unknown: '#ffff00'
        };

        const color = statusColors[status] || statusColors.unknown;
        const svgIcon = this.createTacticalSymbol(type, color);

        const marker = L.marker([lat, lon], {
            icon: L.divIcon({
                className: 'tactical-marker',
                html: svgIcon,
                iconSize: [40, 40],
                iconAnchor: [20, 20],
                popupAnchor: [0, -20]
            })
        });

        const popupContent = `
            <div style="color: ${color}; background: rgba(0, 0, 0, 0.8); padding: 10px; border-radius: 4px; min-width: 150px;">
                <strong>${label}</strong><br>
                Type: ${type}<br>
                Status: ${status}<br>
                Pos: ${lat.toFixed(4)}, ${lon.toFixed(4)}
            </div>
        `;

        marker.bindPopup(popupContent);
        marker.addTo(this.map);

        this.tacticalMarkers.push({
            marker: marker,
            type: type,
            status: status,
            label: label
        });

        return marker;
    }

    /**
     * Create NATO tactical symbol SVG
     */
    createTacticalSymbol(type, color) {
        const size = 40;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', size);
        svg.setAttribute('height', size);
        svg.setAttribute('viewBox', `0 0 ${size} ${size}`);

        let shape;
        const center = size / 2;

        switch (type) {
            case 'infantry':
                // Rectangle
                shape = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                shape.setAttribute('x', center - 12);
                shape.setAttribute('y', center - 16);
                shape.setAttribute('width', 24);
                shape.setAttribute('height', 32);
                break;

            case 'armor':
                // Diamond
                shape = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
                shape.setAttribute('points', `${center},${center - 16} ${center + 16},${center} ${center},${center + 16} ${center - 16},${center}`);
                break;

            case 'air':
                // Circle with wings
                shape = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                circle.setAttribute('cx', center);
                circle.setAttribute('cy', center);
                circle.setAttribute('r', 8);
                circle.setAttribute('fill', color);
                circle.setAttribute('stroke', color);
                circle.setAttribute('stroke-width', 1);
                shape.appendChild(circle);

                const leftWing = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                leftWing.setAttribute('x1', center - 8);
                leftWing.setAttribute('y1', center);
                leftWing.setAttribute('x2', center - 16);
                leftWing.setAttribute('y2', center);
                leftWing.setAttribute('stroke', color);
                leftWing.setAttribute('stroke-width', 2);
                shape.appendChild(leftWing);

                const rightWing = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                rightWing.setAttribute('x1', center + 8);
                rightWing.setAttribute('y1', center);
                rightWing.setAttribute('x2', center + 16);
                rightWing.setAttribute('y2', center);
                rightWing.setAttribute('stroke', color);
                rightWing.setAttribute('stroke-width', 2);
                shape.appendChild(rightWing);

                svg.appendChild(shape);
                return svg.outerHTML;

            case 'naval':
            default:
                // Circle
                shape = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                shape.setAttribute('cx', center);
                shape.setAttribute('cy', center);
                shape.setAttribute('r', 12);
                break;
        }

        shape.setAttribute('fill', color);
        shape.setAttribute('stroke', color);
        shape.setAttribute('stroke-width', 1);
        shape.setAttribute('opacity', '0.85');

        svg.appendChild(shape);

        // Add border circle
        const border = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        border.setAttribute('cx', center);
        border.setAttribute('cy', center);
        border.setAttribute('r', 16);
        border.setAttribute('fill', 'none');
        border.setAttribute('stroke', color);
        border.setAttribute('stroke-width', 1);
        border.setAttribute('opacity', '0.5');
        svg.appendChild(border);

        return svg.outerHTML;
    }

    /**
     * Initialize tactical line elements
     */
    initTacticalLines() {
        this.tacticalLines = L.layerGroup();
        this.tacticalLines.addTo(this.map);
        this.overlays.tacticalLines = this.tacticalLines;
    }

    /**
     * Add a phase line (dashed line)
     */
    addPhaseLine(latlngs, label) {
        const line = L.polyline(latlngs, {
            color: '#ffff00',
            weight: 2,
            dashArray: '5, 5',
            opacity: 0.8,
            interactive: true,
            pane: 'overlayPane'
        });

        if (label) {
            const midpoint = latlngs[Math.floor(latlngs.length / 2)];
            const labelMarker = L.marker(midpoint, {
                icon: L.divIcon({
                    className: 'tactical-line-label',
                    html: `<div style="background: rgba(0, 0, 0, 0.7); color: #ffff00; padding: 4px 8px; border-radius: 3px; font-size: 11px; font-weight: bold;">${label}</div>`,
                    iconSize: [60, 20],
                    iconAnchor: [30, 10]
                }),
                interactive: false,
                pane: 'markerPane'
            });
            this.tacticalLines.addLayer(labelMarker);
        }

        this.tacticalLines.addLayer(line);
        return line;
    }

    /**
     * Add an axis of advance (solid line with arrows)
     */
    addAxisOfAdvance(latlngs, label) {
        const line = L.polyline(latlngs, {
            color: '#00ff41',
            weight: 2,
            dashArray: '',
            opacity: 0.8,
            interactive: true,
            pane: 'overlayPane'
        });

        // Add arrows along the line
        this.addArrowsToLine(latlngs, '#00ff41');

        if (label) {
            const midpoint = latlngs[Math.floor(latlngs.length / 2)];
            const labelMarker = L.marker(midpoint, {
                icon: L.divIcon({
                    className: 'tactical-line-label',
                    html: `<div style="background: rgba(0, 0, 0, 0.7); color: #00ff41; padding: 4px 8px; border-radius: 3px; font-size: 11px; font-weight: bold;">${label}</div>`,
                    iconSize: [80, 20],
                    iconAnchor: [40, 10]
                }),
                interactive: false,
                pane: 'markerPane'
            });
            this.tacticalLines.addLayer(labelMarker);
        }

        this.tacticalLines.addLayer(line);
        return line;
    }

    /**
     * Add FLOT line (Forward Line of Own Troops - thick solid line)
     */
    addFLOT(latlngs, label) {
        const line = L.polyline(latlngs, {
            color: '#0033ff',
            weight: 4,
            dashArray: '',
            opacity: 0.9,
            interactive: true,
            pane: 'overlayPane'
        });

        if (label) {
            const midpoint = latlngs[Math.floor(latlngs.length / 2)];
            const labelMarker = L.marker(midpoint, {
                icon: L.divIcon({
                    className: 'tactical-line-label',
                    html: `<div style="background: rgba(0, 0, 0, 0.7); color: #0033ff; padding: 4px 8px; border-radius: 3px; font-size: 11px; font-weight: bold; border: 2px solid #0033ff;">${label}</div>`,
                    iconSize: [100, 24],
                    iconAnchor: [50, 12]
                }),
                interactive: false,
                pane: 'markerPane'
            });
            this.tacticalLines.addLayer(labelMarker);
        }

        this.tacticalLines.addLayer(line);
        return line;
    }

    /**
     * Add arrows to indicate direction of advance
     */
    addArrowsToLine(latlngs, color) {
        // Add arrows at regular intervals
        const step = Math.max(1, Math.floor(latlngs.length / 5));

        for (let i = 0; i < latlngs.length - step; i += step) {
            const from = latlngs[i];
            const to = latlngs[i + step];

            const angle = Math.atan2(
                to[1] - from[1],
                to[0] - from[0]
            );

            const arrowSize = 0.003; // degrees

            const arrowPoint = [to[0], to[1]];
            const leftPoint = [
                to[0] - arrowSize * Math.cos(angle - Math.PI / 6),
                to[1] - arrowSize * Math.sin(angle - Math.PI / 6)
            ];
            const rightPoint = [
                to[0] - arrowSize * Math.cos(angle + Math.PI / 6),
                to[1] - arrowSize * Math.sin(angle + Math.PI / 6)
            ];

            const arrowPolyline = L.polyline([leftPoint, arrowPoint, rightPoint], {
                color: color,
                weight: 1.5,
                dashArray: '',
                opacity: 0.8,
                interactive: false,
                pane: 'overlayPane'
            });

            this.tacticalLines.addLayer(arrowPolyline);
        }
    }

    /**
     * Initialize target marker with pulsing ring
     */
    initTargetMarker() {
        const centerLat = this.map.getCenter().lat;
        const centerLon = this.map.getCenter().lng;

        // Create pulsing ring animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes pulse-ring {
                0% {
                    box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.7);
                }
                50% {
                    box-shadow: 0 0 0 10px rgba(255, 0, 0, 0);
                }
                100% {
                    box-shadow: 0 0 0 0 rgba(255, 0, 0, 0);
                }
            }

            .target-marker {
                animation: pulse-ring 2s infinite;
                width: 12px;
                height: 12px;
                background: #ff0000;
                border-radius: 50%;
                border: 2px solid #ff0000;
            }

            .target-label {
                background: rgba(0, 0, 0, 0.8);
                color: #ff0000;
                padding: 4px 8px;
                border-radius: 3px;
                font-size: 10px;
                font-weight: bold;
                border: 1px solid #ff0000;
                white-space: nowrap;
            }
        `;
        document.head.appendChild(style);

        const mgrsCoord = this.latLngToMGRS(centerLat, centerLon);

        this.targetMarker = L.marker([centerLat, centerLon], {
            icon: L.divIcon({
                className: 'target-marker',
                iconSize: [12, 12],
                iconAnchor: [6, 6],
                popupAnchor: [0, -10]
            })
        });

        const popupContent = `
            <div class="target-label">
                <strong>TARGET</strong><br>
                MGRS: ${mgrsCoord}<br>
                ${centerLat.toFixed(4)}, ${centerLon.toFixed(4)}
            </div>
        `;

        this.targetMarker.bindPopup(popupContent);
        this.targetMarker.addTo(this.map);

        this.overlays.targetMarker = this.targetMarker;
    }

    /**
     * Convert lat/lng to MGRS format (simplified)
     */
    latLngToMGRS(lat, lng) {
        // Simplified MGRS formatting
        // Real implementation would use proper MGRS projection
        const zone = Math.floor((lng + 180) / 6) + 1;
        const latBand = this.getLatBand(lat);

        // Simplified grid square and numerical reference
        const easting = Math.floor((lng % 6 + 6) * 100000).toString().padStart(5, '0');
        const northing = Math.floor(((lat % 8) + 8) * 100000).toString().padStart(5, '0');

        return `${zone}${latBand} ${easting} ${northing}`;
    }

    /**
     * Get latitude band letter for MGRS
     */
    getLatBand(lat) {
        const bands = 'CDEFGHJKLMNPQRSTUVWX';
        const bandIndex = Math.floor((lat + 80) / 8);
        return bands[Math.max(0, Math.min(19, bandIndex))];
    }

    /**
     * Update target marker position
     */
    updateTargetMarker(lat, lon) {
        if (this.targetMarker) {
            this.map.removeLayer(this.targetMarker);
        }

        const mgrsCoord = this.latLngToMGRS(lat, lon);

        this.targetMarker = L.marker([lat, lon], {
            icon: L.divIcon({
                className: 'target-marker',
                iconSize: [12, 12],
                iconAnchor: [6, 6],
                popupAnchor: [0, -10]
            })
        });

        const popupContent = `
            <div class="target-label">
                <strong>TARGET</strong><br>
                MGRS: ${mgrsCoord}<br>
                ${lat.toFixed(4)}, ${lon.toFixed(4)}
            </div>
        `;

        this.targetMarker.bindPopup(popupContent);
        this.targetMarker.addTo(this.map);
    }

    /**
     * Toggle overlays on/off
     */
    toggleOverlay(overlayName, enabled) {
        const overlay = this.overlays[overlayName];

        if (!overlay) return;

        if (enabled) {
            if (overlay.addTo) {
                overlay.addTo(this.map);
            }
        } else {
            if (overlay.remove) {
                this.map.removeLayer(overlay);
            }
        }
    }

    /**
     * Toggle all overlays
     */
    toggleAllOverlays(enabled) {
        Object.keys(this.overlays).forEach((key) => {
            this.toggleOverlay(key, enabled);
        });
    }

    /**
     * Clear all tactical markers
     */
    clearTacticalMarkers() {
        this.tacticalMarkers.forEach((item) => {
            this.map.removeLayer(item.marker);
        });
        this.tacticalMarkers = [];
    }

    /**
     * Clear tactical lines
     */
    clearTacticalLines() {
        this.tacticalLines.clearLayers();
    }

    /**
     * Get all tactical markers
     */
    getTacticalMarkers() {
        return this.tacticalMarkers;
    }

    /**
     * Set overlay color scheme
     */
    setColorScheme(gridColor, ringColor, labelColor) {
        this.settings.gridColor = gridColor;
        this.settings.ringColor = ringColor;
        this.settings.gridLabelColor = labelColor;

        // Refresh overlays
        this.updateMGRSGrid();
        this.updateRangeRingsCenter(this.centerPoint[0], this.centerPoint[1]);
    }
}

/**
 * Initialize tactical overlays when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    // Wait for map to be available
    const waitForMap = setInterval(() => {
        if (window.map) {
            clearInterval(waitForMap);
            window.tacticalOverlays = new TacticalOverlays(window.map);
            window.tacticalOverlays.init();

            // Log initialization
            console.log('Tactical Overlays initialized successfully');
        }
    }, 500);
});
