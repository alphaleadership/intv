/**
 * Military Components JavaScript
 * Core functionality for military-themed interface components
 */

class MilitarySystem {
    constructor() {
        this.initialized = false;
        this.hud = null;
        this.audio = null;
        this.scan = null;
        this.glitch = null;
        this.progress = null;
        this.config = {
            theme: {
                colors: {
                    primary: '#1a4d3a',
                    secondary: '#2d5a3d',
                    accent: '#ff6b35',
                    text: '#00ff41',
                    background: '#0a0f0a'
                },
                fonts: {
                    primary: "'Orbitron', 'Courier New', monospace",
                    secondary: "'Rajdhani', sans-serif",
                    mono: "'Courier New', Courier, monospace"
                }
            },
            animations: {
                enabled: true,
                bootSequence: true,
                scanEffects: true,
                glitchEffects: false
            },
            hud: {
                enabled: true,
                showCoordinates: true,
                showTime: true,
                showClassification: true,
                showStatusBar: true
            }
        };
    }

    /**
     * Initialize the military system
     */
    init() {
        if (this.initialized) {
            console.warn('Military system already initialized');
            return;
        }

        console.log('Initializing Military System...');
        
        try {
            // Reference sub-systems from global scope if not already set
            this.audio = this.audio || window.MilitaryAudio;
            this.scan = this.scan || window.MilitaryScanSystem;
            this.glitch = this.glitch || window.MilitaryGlitchSystem;
            this.progress = this.progress || window.MilitaryProgressSystem;

            // Set start time for uptime calculation
            if (!window.militaryStartTime) {
                window.militaryStartTime = Date.now();
            }
            
            this.applyMilitaryTheme();
            this.enhanceExistingElements();
            this.initializeHUD();
            this.initialized = true;
            console.log('Military System initialized successfully');
        } catch (error) {
            console.error('Failed to initialize Military System:', error);
            this.fallbackToOriginal();
        }
    }

    /**
     * Initialize the HUD system
     */
    initializeHUD() {
        if (this.config.hud.enabled) {
            this.hud = new MilitaryHUD();
            
            // Configure HUD based on system config
            Object.assign(this.hud.config, this.config.hud);
            
            // Initialize HUD
            this.hud.init();
            
            // Set up coordinate updates from map interactions
            this.setupMapIntegration();
        }
    }

    /**
     * Set up integration with existing map functionality
     */
    setupMapIntegration() {
        // Listen for coordinate input changes
        const latInput = document.getElementById('lat-input');
        const lonInput = document.getElementById('lon-input');
        
        if (latInput && lonInput && this.hud) {
            const updateCoordinates = () => {
                const lat = parseFloat(latInput.value) || 48.8566;
                const lon = parseFloat(lonInput.value) || 2.3522;
                
                // Validate coordinates
                if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
                    this.hud.updateCoordinates(lat, lon);
                    
                    // Set as origin if this is the first valid coordinate
                    if (!this.hud.originCoordinates) {
                        this.hud.setOriginCoordinates(lat, lon);
                    }
                }
            };
            
            // Add real-time validation and formatting
            const validateAndFormat = (input, type) => {
                input.addEventListener('input', (e) => {
                    let value = e.target.value;
                    
                    // Remove invalid characters
                    value = value.replace(/[^-0-9.]/g, '');
                    
                    // Validate range
                    const num = parseFloat(value);
                    if (!isNaN(num)) {
                        if (type === 'lat' && (num < -90 || num > 90)) {
                            input.style.borderColor = 'var(--military-error)';
                        } else if (type === 'lon' && (num < -180 || num > 180)) {
                            input.style.borderColor = 'var(--military-error)';
                        } else {
                            input.style.borderColor = 'var(--military-success)';
                        }
                    } else if (value !== '' && value !== '-') {
                        input.style.borderColor = 'var(--military-error)';
                    } else {
                        input.style.borderColor = 'var(--military-border)';
                    }
                    
                    updateCoordinates();
                });
                
                // Format on blur
                input.addEventListener('blur', (e) => {
                    const num = parseFloat(e.target.value);
                    if (!isNaN(num)) {
                        e.target.value = num.toFixed(6);
                        updateCoordinates();
                    }
                });
            };
            
            validateAndFormat(latInput, 'lat');
            validateAndFormat(lonInput, 'lon');
            
            // Initial update
            updateCoordinates();
        }
        
        // Try to integrate with Leaflet map if present
        this.setupLeafletIntegration();
    }

    /**
     * Set up integration with Leaflet map
     */
    setupLeafletIntegration() {
        // Wait for map to be initialized
        setTimeout(() => {
            if (window.map && this.hud) {
                // Listen for map clicks
                window.map.on('click', (e) => {
                    const lat = e.latlng.lat;
                    const lon = e.latlng.lng;
                    
                    // Update HUD coordinates
                    this.hud.updateCoordinates(lat, lon);
                    
                    // Update input fields
                    const latInput = document.getElementById('lat-input');
                    const lonInput = document.getElementById('lon-input');
                    
                    if (latInput) latInput.value = lat.toFixed(6);
                    if (lonInput) lonInput.value = lon.toFixed(6);
                });
                
                // Listen for map moves
                window.map.on('moveend', () => {
                    const center = window.map.getCenter();
                    this.hud.updateCoordinates(center.lat, center.lng);
                });
                
                console.log('Leaflet map integration established');
            }
        }, 1000);
    }

    /**
     * Apply military theme to the document
     */
    applyMilitaryTheme() {
        // Add military theme class to body
        document.body.classList.add('military-theme');
        
        // Add animation page class if on animation page
        const isAnimationPage = window.location.pathname.includes('animation.html') || 
                               document.getElementById('mapid') !== null;
        if (isAnimationPage) {
            document.body.classList.add('animation-page');
        }
        
        // Apply grid background to body
        document.body.classList.add('military-grid-bg');
        
        // Set CSS custom properties for dynamic theming
        const root = document.documentElement;
        Object.entries(this.config.theme.colors).forEach(([key, value]) => {
            root.style.setProperty(`--military-${key}`, value);
        });
    }

    /**
     * Enhance existing HTML elements with military styling
     */
    enhanceExistingElements() {
        // Enhance buttons
        const buttons = document.querySelectorAll('button');
        buttons.forEach(button => {
            if (!button.classList.contains('military-button')) {
                button.classList.add('military-button');
            }
        });

        // Enhance input fields
        const inputs = document.querySelectorAll('input[type="text"], textarea');
        inputs.forEach(input => {
            if (!input.classList.contains('military-input')) {
                input.classList.add('military-input');
            }
        });

        // Enhance containers
        const containers = document.querySelectorAll('.container');
        containers.forEach(container => {
            container.classList.add('military-container');
        });

        // Add military styling to specific elements
        this.enhanceSpecificElements();
    }

    /**
     * Enhance specific elements based on their IDs or classes
     */
    enhanceSpecificElements() {
        // Enhance the main container
        const mainContainer = document.querySelector('.container');
        if (mainContainer) {
            mainContainer.classList.add('military-fade-in');
        }

        // Enhance the map container
        const mapContainer = document.getElementById('mapid');
        if (mapContainer) {
            mapContainer.classList.add('military-border');
        }

        // Enhance the output container
        const outputContainer = document.getElementById('output');
        if (outputContainer) {
            outputContainer.classList.add('military-border', 'military-container');
        }

        // Enhance coordinate inputs container
        const coordsContainer = document.querySelector('.coords-container');
        if (coordsContainer) {
            coordsContainer.classList.add('military-fade-in');
        }

        // Add scan effect to generate button
        const generateBtn = document.getElementById('generate-btn');
        if (generateBtn) {
            generateBtn.classList.add('military-scan-effect');
        }

        // Enhance author input specifically
        const authorInput = document.getElementById('author-input');
        if (authorInput) {
            authorInput.classList.add('military-input');
            authorInput.placeholder = authorInput.placeholder.toUpperCase();
        }

        // Enhance text input
        const textInput = document.getElementById('text-input');
        if (textInput) {
            textInput.placeholder = textInput.placeholder.toUpperCase();
        }

        // Enhance coordinate inputs
        const coordInputs = document.querySelectorAll('.coords-container input');
        coordInputs.forEach(input => {
            input.placeholder = input.placeholder.toUpperCase();
        });

        // Add military styling to intro overlay
        const introOverlay = document.getElementById('intro-overlay');
        if (introOverlay) {
            introOverlay.classList.add('military-fade-in');
        }

        // Add military styling to author display
        const authorDisplay = document.getElementById('author-display');
        if (authorDisplay) {
            authorDisplay.classList.add('military-text-secondary');
        }
    }

    /**
     * Create military-styled element
     */
    createElement(tag, classes = [], attributes = {}) {
        const element = document.createElement(tag);
        
        // Add military classes
        classes.forEach(className => {
            element.classList.add(className);
        });
        
        // Set attributes
        Object.entries(attributes).forEach(([key, value]) => {
            element.setAttribute(key, value);
        });
        
        return element;
    }

    /**
     * Add military glow effect to element
     */
    addGlowEffect(element, duration = 2000) {
        element.classList.add('military-glow');
        setTimeout(() => {
            element.classList.remove('military-glow');
        }, duration);
    }

    /**
     * Add military pulse effect to element
     */
    addPulseEffect(element) {
        element.classList.add('military-pulse');
    }

    /**
     * Remove military pulse effect from element
     */
    removePulseEffect(element) {
        element.classList.remove('military-pulse');
    }

    /**
     * Show military-styled notification
     */
    showNotification(message, type = 'info', duration = 3000) {
        const notification = this.createElement('div', [
            'military-notification',
            `military-notification-${type}`,
            'military-fade-in'
        ]);
        
        notification.textContent = message.toUpperCase();
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 24px;
            background: var(--military-primary);
            border: 2px solid var(--military-border);
            color: var(--military-text);
            font-family: var(--military-font-primary);
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            z-index: 10000;
            clip-path: polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%);
        `;
        
        // Add type-specific styling
        switch (type) {
            case 'success':
                notification.style.borderColor = 'var(--military-success)';
                notification.style.color = 'var(--military-success)';
                break;
            case 'warning':
                notification.style.borderColor = 'var(--military-warning)';
                notification.style.color = 'var(--military-warning)';
                break;
            case 'error':
                notification.style.borderColor = 'var(--military-error)';
                notification.style.color = 'var(--military-error)';
                break;
        }
        
        document.body.appendChild(notification);
        
        // Auto-remove notification
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, duration);
    }

    /**
     * Fallback to original styling if military theme fails
     */
    fallbackToOriginal() {
        console.warn('Falling back to original styling');
        document.body.classList.remove('military-theme', 'military-grid-bg');
        
        // Remove military classes from elements
        const militaryElements = document.querySelectorAll('[class*="military-"]');
        militaryElements.forEach(element => {
            const classes = Array.from(element.classList);
            classes.forEach(className => {
                if (className.startsWith('military-')) {
                    element.classList.remove(className);
                }
            });
        });
    }

    /**
     * Update military theme dynamically
     */
    updateTheme(newConfig) {
        if (newConfig.colors) {
            const root = document.documentElement;
            Object.entries(newConfig.colors).forEach(([key, value]) => {
                root.style.setProperty(`--military-${key}`, value);
            });
        }
        
        if (newConfig.animations !== undefined) {
            this.config.animations.enabled = newConfig.animations;
        }
        
        console.log('Military theme updated:', newConfig);
    }

    /**
     * Toggle military theme on/off
     */
    toggleTheme() {
        const body = document.body;
        const isActive = body.classList.contains('military-theme');
        
        if (isActive) {
            this.deactivateTheme();
        } else {
            this.activateTheme();
        }
        
        return !isActive;
    }

    /**
     * Activate military theme
     */
    activateTheme() {
        document.body.classList.add('military-theme', 'military-grid-bg');
        this.enhanceExistingElements();
        console.log('Military theme activated');
    }

    /**
     * Deactivate military theme
     */
    deactivateTheme() {
        document.body.classList.remove('military-theme', 'military-grid-bg');
        console.log('Military theme deactivated');
    }

    /**
     * Get system status
     */
    getStatus() {
        return {
            initialized: this.initialized,
            theme: 'military',
            version: '1.0.0',
            active: document.body.classList.contains('military-theme'),
            components: {
                theme: true,
                animations: this.config.animations.enabled,
                hud: this.hud ? this.hud.initialized : false,
                audio: false // Will be implemented in later tasks
            },
            hud: this.hud ? this.hud.getStatus() : null
        };
    }
}

// Utility functions for military formatting
class MilitaryUtils {
    /**
     * Format text in military style
     */
    static formatMilitaryText(text) {
        return text.toUpperCase().replace(/\s+/g, ' ').trim();
    }

    /**
     * Generate military timestamp (ZULU time)
     */
    static getZuluTime() {
        const now = new Date();
        const zulu = now.toISOString().replace('T', ' ').substring(0, 19) + 'Z';
        return zulu;
    }

    /**
     * Format coordinates in military style
     */
    static formatCoordinates(lat, lon) {
        const latDir = lat >= 0 ? 'N' : 'S';
        const lonDir = lon >= 0 ? 'E' : 'W';
        
        return {
            decimal: `${Math.abs(lat).toFixed(6)}°${latDir} ${Math.abs(lon).toFixed(6)}°${lonDir}`,
            dms: this.toDMS(lat, lon)
        };
    }

    /**
     * Convert decimal degrees to degrees, minutes, seconds
     */
    static toDMS(lat, lon) {
        const convertToDMS = (coord, isLat) => {
            const absolute = Math.abs(coord);
            const degrees = Math.floor(absolute);
            const minutes = Math.floor((absolute - degrees) * 60);
            const seconds = ((absolute - degrees - minutes / 60) * 3600).toFixed(2);
            const direction = isLat ? (coord >= 0 ? 'N' : 'S') : (coord >= 0 ? 'E' : 'W');
            
            return `${degrees}°${minutes}'${seconds}"${direction}`;
        };
        
        return {
            lat: convertToDMS(lat, true),
            lon: convertToDMS(lon, false)
        };
    }

    /**
     * Generate military-style random ID
     */
    static generateMilitaryId(prefix = 'MIL') {
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).substring(2, 8);
        return `${prefix}-${timestamp}-${random}`.toUpperCase();
    }

    /**
     * Validate military input format
     */
    static validateMilitaryInput(input, type = 'text') {
        switch (type) {
            case 'coordinates':
                const coordRegex = /^-?\d+\.?\d*$/;
                return coordRegex.test(input);
            case 'zoom':
                const zoom = parseInt(input);
                return !isNaN(zoom) && zoom >= 1 && zoom <= 20;
            case 'text':
                return input.trim().length > 0;
            default:
                return true;
        }
    }

    /**
     * Format input for military display
     */
    static formatMilitaryInput(input, type = 'text') {
        switch (type) {
            case 'coordinates':
                const num = parseFloat(input);
                return isNaN(num) ? input : num.toFixed(6);
            case 'text':
                return input.toUpperCase().trim();
            default:
                return input;
        }
    }

    /**
     * Convert decimal degrees to MGRS (Military Grid Reference System)
     * This is a simplified implementation for demonstration purposes
     */
    static convertToMGRS(lat, lon) {
        try {
            // This is a simplified MGRS conversion
            // In a real implementation, you would use a proper MGRS library
            const utm = this.convertToUTM(lat, lon);
            
            // Get the 100km grid square letters
            const gridSquare = this.getGridSquareLetters(utm.zone, utm.easting, utm.northing);
            
            // Get 5-digit easting and northing (10m precision)
            const easting5 = Math.floor(utm.easting % 100000).toString().padStart(5, '0');
            const northing5 = Math.floor(utm.northing % 100000).toString().padStart(5, '0');
            
            return `${utm.zone}${gridSquare}${easting5}${northing5}`;
        } catch (error) {
            console.warn('MGRS conversion failed:', error);
            return 'INVALID';
        }
    }

    /**
     * Convert decimal degrees to UTM (Universal Transverse Mercator)
     */
    static convertToUTM(lat, lon) {
        try {
            // UTM zone calculation
            const zoneNumber = Math.floor((lon + 180) / 6) + 1;
            const zoneLetter = this.getUTMZoneLetter(lat);
            
            // Convert to radians
            const latRad = lat * Math.PI / 180;
            const lonRad = lon * Math.PI / 180;
            
            // UTM parameters
            const a = 6378137; // WGS84 semi-major axis
            const e = 0.0818191908426; // WGS84 first eccentricity
            const k0 = 0.9996; // UTM scale factor
            
            // Central meridian for the zone
            const lonOrigin = (zoneNumber - 1) * 6 - 180 + 3;
            const lonOriginRad = lonOrigin * Math.PI / 180;
            
            // Calculate UTM coordinates (simplified)
            const N = a / Math.sqrt(1 - e * e * Math.sin(latRad) * Math.sin(latRad));
            const T = Math.tan(latRad) * Math.tan(latRad);
            const C = (e * e / (1 - e * e)) * Math.cos(latRad) * Math.cos(latRad);
            const A = Math.cos(latRad) * (lonRad - lonOriginRad);
            
            const M = a * ((1 - e * e / 4 - 3 * e * e * e * e / 64) * latRad
                - (3 * e * e / 8 + 3 * e * e * e * e / 32) * Math.sin(2 * latRad)
                + (15 * e * e * e * e / 256) * Math.sin(4 * latRad));
            
            const easting = k0 * N * (A + (1 - T + C) * A * A * A / 6
                + (5 - 18 * T + T * T + 72 * C - 58 * (e * e / (1 - e * e))) * A * A * A * A * A / 120) + 500000;
            
            let northing = k0 * (M + N * Math.tan(latRad) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A * A * A * A / 24
                + (61 - 58 * T + T * T + 600 * C - 330 * (e * e / (1 - e * e))) * A * A * A * A * A * A / 720));
            
            // Add false northing for southern hemisphere
            if (lat < 0) {
                northing += 10000000;
            }
            
            return {
                zone: `${zoneNumber}${zoneLetter}`,
                zoneNumber: zoneNumber,
                zoneLetter: zoneLetter,
                easting: Math.round(easting),
                northing: Math.round(northing)
            };
        } catch (error) {
            console.warn('UTM conversion failed:', error);
            return {
                zone: 'INVALID',
                zoneNumber: 0,
                zoneLetter: 'X',
                easting: 0,
                northing: 0
            };
        }
    }

    /**
     * Get UTM zone letter based on latitude
     */
    static getUTMZoneLetter(lat) {
        const letters = 'CDEFGHJKLMNPQRSTUVWXX';
        let index = Math.floor((lat + 80) / 8);
        
        if (index < 0) index = 0;
        if (index >= letters.length) index = letters.length - 1;
        
        return letters[index];
    }

    /**
     * Get MGRS grid square letters (simplified implementation)
     */
    static getGridSquareLetters(zone, easting, northing) {
        // This is a very simplified implementation
        // Real MGRS uses complex lookup tables
        const eastingLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        const northingLetters = 'ABCDEFGHJKLMNPQRSTUV';
        
        const eastingIndex = Math.floor(easting / 100000) % eastingLetters.length;
        const northingIndex = Math.floor(northing / 100000) % northingLetters.length;
        
        return eastingLetters[eastingIndex] + northingLetters[northingIndex];
    }

    /**
     * Convert MGRS to decimal degrees (simplified)
     */
    static convertMGRSToDecimal(mgrs) {
        try {
            // This would require a full MGRS parsing implementation
            // For now, return a placeholder
            console.warn('MGRS to decimal conversion not fully implemented');
            return { lat: 0, lon: 0 };
        } catch (error) {
            console.warn('MGRS parsing failed:', error);
            return { lat: 0, lon: 0 };
        }
    }

    /**
     * Validate coordinate formats
     */
    static validateCoordinateFormat(input, format = 'decimal') {
        switch (format) {
            case 'decimal':
                const decimalRegex = /^-?\d+\.?\d*$/;
                return decimalRegex.test(input);
            case 'mgrs':
                const mgrsRegex = /^\d{1,2}[A-Z]{3}\d{10}$/;
                return mgrsRegex.test(input.replace(/\s/g, ''));
            case 'utm':
                const utmRegex = /^\d{1,2}[A-Z]\s+\d+\s+\d+$/;
                return utmRegex.test(input);
            default:
                return false;
        }
    }
}

/**
 * Military Progress Bar System
 * Handles creation and management of military-styled progress indicators
 */
class MilitaryProgressSystem {
    constructor() {
        this.progressBars = new Map();
        this.progressId = 0;
    }

    /**
     * Create a military progress bar
     */
    createProgressBar(container, options = {}) {
        const config = {
            id: options.id || `military-progress-${++this.progressId}`,
            value: options.value || 0,
            max: options.max || 100,
            label: options.label || '',
            type: options.type || 'default', // default, warning, error, success
            showText: options.showText !== false,
            animated: options.animated !== false,
            height: options.height || 20
        };

        // Create progress container
        const progressContainer = document.createElement('div');
        progressContainer.className = `military-progress-container military-progress-${config.type}`;
        progressContainer.style.height = `${config.height}px`;
        progressContainer.id = config.id;

        // Create progress bar
        const progressBar = document.createElement('div');
        progressBar.className = 'military-progress-bar';
        progressBar.style.width = `${(config.value / config.max) * 100}%`;

        // Create progress text
        if (config.showText) {
            const progressText = document.createElement('div');
            progressText.className = 'military-progress-text';
            progressText.textContent = config.label || `${Math.round((config.value / config.max) * 100)}%`;
            progressContainer.appendChild(progressText);
        }

        progressContainer.appendChild(progressBar);

        // Add to container
        if (typeof container === 'string') {
            container = document.querySelector(container);
        }
        if (container) {
            container.appendChild(progressContainer);
        }

        // Store reference
        this.progressBars.set(config.id, {
            element: progressContainer,
            bar: progressBar,
            text: progressContainer.querySelector('.military-progress-text'),
            config: config
        });

        return config.id;
    }

    /**
     * Update progress bar value
     */
    updateProgress(id, value, label = null) {
        const progressData = this.progressBars.get(id);
        if (!progressData) {
            console.warn(`Progress bar ${id} not found`);
            return false;
        }

        const percentage = Math.min(100, Math.max(0, (value / progressData.config.max) * 100));
        
        // Update bar width
        progressData.bar.style.width = `${percentage}%`;
        
        // Update text
        if (progressData.text) {
            progressData.text.textContent = label || `${Math.round(percentage)}%`;
        }

        // Update config
        progressData.config.value = value;

        return true;
    }

    /**
     * Create a loading spinner
     */
    createSpinner(container, options = {}) {
        const config = {
            id: options.id || `military-spinner-${++this.progressId}`,
            size: options.size || 40,
            label: options.label || 'LOADING...'
        };

        const spinnerContainer = document.createElement('div');
        spinnerContainer.className = 'military-loading-container';
        spinnerContainer.id = config.id;
        spinnerContainer.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 10px;
            padding: 20px;
        `;

        const spinner = document.createElement('div');
        spinner.className = 'military-loading-spinner';
        spinner.style.width = `${config.size}px`;
        spinner.style.height = `${config.size}px`;

        const label = document.createElement('div');
        label.className = 'military-text-mono';
        label.textContent = config.label;
        label.style.cssText = `
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 1px;
        `;

        spinnerContainer.appendChild(spinner);
        spinnerContainer.appendChild(label);

        // Add to container
        if (typeof container === 'string') {
            container = document.querySelector(container);
        }
        if (container) {
            container.appendChild(spinnerContainer);
        }

        return config.id;
    }

    /**
     * Create status indicator
     */
    createStatusIndicator(container, options = {}) {
        const config = {
            id: options.id || `military-status-${++this.progressId}`,
            status: options.status || 'operational', // operational, warning, error, offline
            label: options.label || 'SYSTEM STATUS'
        };

        const statusContainer = document.createElement('div');
        statusContainer.className = `military-status-indicator military-status-${config.status}`;
        statusContainer.id = config.id;
        statusContainer.textContent = config.label;

        // Add to container
        if (typeof container === 'string') {
            container = document.querySelector(container);
        }
        if (container) {
            container.appendChild(statusContainer);
        }

        this.progressBars.set(config.id, {
            element: statusContainer,
            config: config
        });

        return config.id;
    }

    /**
     * Update status indicator
     */
    updateStatus(id, status, label = null) {
        const statusData = this.progressBars.get(id);
        if (!statusData) {
            console.warn(`Status indicator ${id} not found`);
            return false;
        }

        // Remove old status class
        statusData.element.className = statusData.element.className.replace(/military-status-\w+/g, '');
        
        // Add new status class
        statusData.element.classList.add(`military-status-${status}`);
        
        // Update label
        if (label) {
            statusData.element.textContent = label;
        }

        // Update config
        statusData.config.status = status;
        if (label) statusData.config.label = label;

        return true;
    }

    /**
     * Create progress steps
     */
    createProgressSteps(container, steps, options = {}) {
        const config = {
            id: options.id || `military-steps-${++this.progressId}`,
            currentStep: options.currentStep || 0
        };

        const stepsContainer = document.createElement('div');
        stepsContainer.className = 'military-progress-steps';
        stepsContainer.id = config.id;

        steps.forEach((step, index) => {
            const stepElement = document.createElement('div');
            stepElement.className = 'military-progress-step';
            
            // Determine step state
            if (index < config.currentStep) {
                stepElement.classList.add('completed');
            } else if (index === config.currentStep) {
                stepElement.classList.add('active');
            }

            const circle = document.createElement('div');
            circle.className = 'military-progress-step-circle';
            circle.textContent = index + 1;

            const label = document.createElement('div');
            label.className = 'military-progress-step-label';
            label.textContent = step.label || `STEP ${index + 1}`;

            stepElement.appendChild(circle);
            stepElement.appendChild(label);
            stepsContainer.appendChild(stepElement);
        });

        // Add to container
        if (typeof container === 'string') {
            container = document.querySelector(container);
        }
        if (container) {
            container.appendChild(stepsContainer);
        }

        this.progressBars.set(config.id, {
            element: stepsContainer,
            config: config,
            steps: steps
        });

        return config.id;
    }

    /**
     * Update progress steps
     */
    updateProgressSteps(id, currentStep) {
        const stepsData = this.progressBars.get(id);
        if (!stepsData) {
            console.warn(`Progress steps ${id} not found`);
            return false;
        }

        const stepElements = stepsData.element.querySelectorAll('.military-progress-step');
        
        stepElements.forEach((stepElement, index) => {
            // Remove all state classes
            stepElement.classList.remove('completed', 'active', 'error');
            
            // Add appropriate state class
            if (index < currentStep) {
                stepElement.classList.add('completed');
            } else if (index === currentStep) {
                stepElement.classList.add('active');
            }
        });

        stepsData.config.currentStep = currentStep;
        return true;
    }

    /**
     * Create circular progress
     */
    createCircularProgress(container, options = {}) {
        const config = {
            id: options.id || `military-circular-${++this.progressId}`,
            value: options.value || 0,
            max: options.max || 100,
            size: options.size || 80,
            strokeWidth: options.strokeWidth || 4
        };

        const radius = (config.size - config.strokeWidth) / 2;
        const circumference = 2 * Math.PI * radius;

        const progressContainer = document.createElement('div');
        progressContainer.className = 'military-circular-progress';
        progressContainer.id = config.id;
        progressContainer.style.width = `${config.size}px`;
        progressContainer.style.height = `${config.size}px`;

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', config.size);
        svg.setAttribute('height', config.size);

        // Background circle
        const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        bgCircle.setAttribute('class', 'military-circular-progress-bg');
        bgCircle.setAttribute('cx', config.size / 2);
        bgCircle.setAttribute('cy', config.size / 2);
        bgCircle.setAttribute('r', radius);
        bgCircle.setAttribute('stroke-width', config.strokeWidth);

        // Progress circle
        const progressCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        progressCircle.setAttribute('class', 'military-circular-progress-bar');
        progressCircle.setAttribute('cx', config.size / 2);
        progressCircle.setAttribute('cy', config.size / 2);
        progressCircle.setAttribute('r', radius);
        progressCircle.setAttribute('stroke-width', config.strokeWidth);
        progressCircle.setAttribute('stroke-dasharray', circumference);
        
        const offset = circumference - (config.value / config.max) * circumference;
        progressCircle.setAttribute('stroke-dashoffset', offset);

        // Text
        const text = document.createElement('div');
        text.className = 'military-circular-progress-text';
        text.textContent = `${Math.round((config.value / config.max) * 100)}%`;

        svg.appendChild(bgCircle);
        svg.appendChild(progressCircle);
        progressContainer.appendChild(svg);
        progressContainer.appendChild(text);

        // Add to container
        if (typeof container === 'string') {
            container = document.querySelector(container);
        }
        if (container) {
            container.appendChild(progressContainer);
        }

        this.progressBars.set(config.id, {
            element: progressContainer,
            circle: progressCircle,
            text: text,
            config: config,
            circumference: circumference
        });

        return config.id;
    }

    /**
     * Update circular progress
     */
    updateCircularProgress(id, value) {
        const progressData = this.progressBars.get(id);
        if (!progressData) {
            console.warn(`Circular progress ${id} not found`);
            return false;
        }

        const percentage = Math.min(100, Math.max(0, (value / progressData.config.max) * 100));
        const offset = progressData.circumference - (percentage / 100) * progressData.circumference;
        
        progressData.circle.setAttribute('stroke-dashoffset', offset);
        progressData.text.textContent = `${Math.round(percentage)}%`;
        progressData.config.value = value;

        return true;
    }

    /**
     * Remove progress element
     */
    removeProgress(id) {
        const progressData = this.progressBars.get(id);
        if (progressData && progressData.element && progressData.element.parentNode) {
            progressData.element.parentNode.removeChild(progressData.element);
            this.progressBars.delete(id);
            return true;
        }
        return false;
    }

    /**
     * Get all progress elements
     */
    getAllProgress() {
        return Array.from(this.progressBars.entries()).map(([id, data]) => ({
            id,
            type: data.config.type || 'unknown',
            value: data.config.value || 0,
            max: data.config.max || 100
        }));
    }
}

/**
 * Military Glitch and Transition System
 * Handles glitch effects, smooth transitions, and alert animations
 */
class MilitaryGlitchSystem {
    constructor() {
        this.glitchQueue = [];
        this.isGlitching = false;
        this.config = {
            enableGlitch: true,
            glitchIntensity: 'subtle', // subtle, normal, intense
            glitchFrequency: 30000, // 30 seconds between random glitches
            enableTransitions: true
        };
        this.glitchTimer = null;
    }

    /**
     * Initialize the glitch system
     */
    init() {
        console.log('Initializing Military Glitch System...');
        
        // Start random glitch timer if enabled
        if (this.config.enableGlitch) {
            this.startRandomGlitchTimer();
        }
        
        // Apply smooth transitions to existing elements
        this.applyTransitionsToElements();
        
        console.log('Military Glitch System initialized');
    }

    /**
     * Start random glitch timer
     */
    startRandomGlitchTimer() {
        this.glitchTimer = setInterval(() => {
            if (Math.random() < 0.3) { // 30% chance
                this.triggerRandomGlitch();
            }
        }, this.config.glitchFrequency);
    }

    /**
     * Apply smooth transitions to existing elements
     */
    applyTransitionsToElements() {
        // Add smooth transitions to buttons
        document.querySelectorAll('.military-button').forEach(button => {
            button.classList.add('military-smooth-transition-fast');
        });

        // Add smooth transitions to inputs
        document.querySelectorAll('.military-input').forEach(input => {
            input.classList.add('military-smooth-transition');
        });

        // Add smooth transitions to containers
        document.querySelectorAll('.military-container').forEach(container => {
            container.classList.add('military-smooth-transition');
        });
    }

    /**
     * Trigger random glitch effect
     */
    triggerRandomGlitch() {
        const glitchTypes = ['text', 'screen', 'subtle', 'data-corruption'];
        const randomType = glitchTypes[Math.floor(Math.random() * glitchTypes.length)];
        
        // Select random element to glitch
        const elements = document.querySelectorAll('.military-text-primary, .military-button, .military-container');
        if (elements.length > 0) {
            const randomElement = elements[Math.floor(Math.random() * elements.length)];
            this.applyGlitchEffect(randomElement, randomType);
        }
    }

    /**
     * Apply glitch effect to an element
     */
    applyGlitchEffect(element, glitchType = 'text', duration = 300) {
        if (!this.config.enableGlitch) return;

        const glitchClass = `military-glitch-${glitchType}`;
        
        // Store original text for data corruption effect
        if (glitchType === 'data-corruption') {
            element.setAttribute('data-text', element.textContent);
            element.classList.add('military-data-corruption');
        } else {
            element.classList.add(glitchClass);
        }

        // Remove glitch effect after duration
        setTimeout(() => {
            element.classList.remove(glitchClass, 'military-data-corruption');
            element.removeAttribute('data-text');
        }, duration);

        console.log(`Applied ${glitchType} glitch to element:`, element.tagName);
    }

    /**
     * Trigger screen-wide glitch
     */
    triggerScreenGlitch(intensity = 'normal') {
        const body = document.body;
        const glitchClass = intensity === 'intense' ? 'military-glitch-screen' : 'military-subtle-glitch';
        
        body.classList.add(glitchClass);
        
        setTimeout(() => {
            body.classList.remove(glitchClass);
        }, intensity === 'intense' ? 500 : 300);
    }

    /**
     * Apply transition effect to element
     */
    applyTransition(element, transitionType = 'slide-left', callback = null) {
        if (!this.config.enableTransitions) {
            if (callback) callback();
            return;
        }

        const transitionClass = `military-transition-${transitionType}`;
        element.classList.add(transitionClass);

        // Remove transition class after animation
        setTimeout(() => {
            element.classList.remove(transitionClass);
            if (callback) callback();
        }, 800);
    }

    /**
     * Transition between sections
     */
    transitionSection(oldSection, newSection, transitionType = 'slide-left') {
        if (!oldSection || !newSection) return;

        // Exit animation for old section
        oldSection.classList.add('military-section-exit');
        
        setTimeout(() => {
            oldSection.style.display = 'none';
            newSection.style.display = 'block';
            newSection.classList.add('military-section-enter');
            
            // Clean up classes after animation
            setTimeout(() => {
                oldSection.classList.remove('military-section-exit');
                newSection.classList.remove('military-section-enter');
            }, 800);
        }, 400);
    }

    /**
     * Apply alert blink effect
     */
    applyAlertBlink(element, alertType = 'warning', duration = 5000) {
        const blinkClass = alertType === 'error' ? 'military-alert-blink' : 'military-warning-blink';
        
        element.classList.add(blinkClass);
        
        if (duration > 0) {
            setTimeout(() => {
                element.classList.remove(blinkClass);
            }, duration);
        }
    }

    /**
     * Apply static noise effect
     */
    applyStaticNoise(element, duration = 2000) {
        element.classList.add('military-static-noise');
        
        if (duration > 0) {
            setTimeout(() => {
                element.classList.remove('military-static-noise');
            }, duration);
        }
    }

    /**
     * Apply hologram effect
     */
    applyHologramEffect(element, duration = 0) {
        element.classList.add('military-hologram');
        
        if (duration > 0) {
            setTimeout(() => {
                element.classList.remove('military-hologram');
            }, duration);
        }
    }

    /**
     * Create data corruption text effect
     */
    createDataCorruption(element, corruptedText = null, duration = 2000) {
        const originalText = element.textContent;
        const corrupt = corruptedText || this.generateCorruptedText(originalText);
        
        element.setAttribute('data-text', corrupt);
        element.classList.add('military-data-corruption');
        
        setTimeout(() => {
            element.classList.remove('military-data-corruption');
            element.removeAttribute('data-text');
        }, duration);
    }

    /**
     * Generate corrupted text
     */
    generateCorruptedText(originalText) {
        const corruptChars = '█▓▒░▄▀■□▪▫◘◙☼♠♣♥♦';
        let corrupted = '';
        
        for (let i = 0; i < originalText.length; i++) {
            if (Math.random() < 0.3) {
                corrupted += corruptChars[Math.floor(Math.random() * corruptChars.length)];
            } else {
                corrupted += originalText[i];
            }
        }
        
        return corrupted;
    }

    /**
     * Trigger system malfunction simulation
     */
    triggerSystemMalfunction(duration = 3000) {
        console.log('SYSTEM MALFUNCTION DETECTED');
        
        // Screen glitch
        this.triggerScreenGlitch('intense');
        
        // Random element glitches
        const elements = document.querySelectorAll('.military-text-primary, .military-button, .military-status-indicator');
        elements.forEach((element, index) => {
            setTimeout(() => {
                this.applyGlitchEffect(element, 'data-corruption', 500);
            }, index * 100);
        });
        
        // Static noise on containers
        document.querySelectorAll('.military-container').forEach(container => {
            this.applyStaticNoise(container, duration);
        });
        
        // Alert blink on critical elements
        document.querySelectorAll('.military-critical-pulse').forEach(element => {
            this.applyAlertBlink(element, 'error', duration);
        });
    }

    /**
     * Update glitch system configuration
     */
    updateConfig(newConfig) {
        Object.assign(this.config, newConfig);
        
        // Restart timer if frequency changed
        if (newConfig.glitchFrequency && this.glitchTimer) {
            clearInterval(this.glitchTimer);
            this.startRandomGlitchTimer();
        }
        
        console.log('Glitch system config updated:', this.config);
    }

    /**
     * Enable/disable glitch effects
     */
    toggleGlitch(enabled = null) {
        if (enabled === null) {
            this.config.enableGlitch = !this.config.enableGlitch;
        } else {
            this.config.enableGlitch = enabled;
        }
        
        if (this.config.enableGlitch) {
            this.startRandomGlitchTimer();
        } else if (this.glitchTimer) {
            clearInterval(this.glitchTimer);
            this.glitchTimer = null;
        }
        
        return this.config.enableGlitch;
    }

    /**
     * Cleanup glitch system
     */
    cleanup() {
        if (this.glitchTimer) {
            clearInterval(this.glitchTimer);
            this.glitchTimer = null;
        }
        
        // Remove all glitch effects
        const glitchClasses = [
            'military-glitch-text',
            'military-glitch-screen',
            'military-subtle-glitch',
            'military-data-corruption',
            'military-alert-blink',
            'military-warning-blink',
            'military-static-noise',
            'military-hologram'
        ];
        
        glitchClasses.forEach(className => {
            document.querySelectorAll(`.${className}`).forEach(element => {
                element.classList.remove(className);
                element.removeAttribute('data-text');
            });
        });
    }

    /**
     * Get glitch system status
     */
    getStatus() {
        return {
            initialized: true,
            enabled: this.config.enableGlitch,
            intensity: this.config.glitchIntensity,
            frequency: this.config.glitchFrequency,
            transitionsEnabled: this.config.enableTransitions,
            timerActive: this.glitchTimer !== null
        };
    }
}

/**
 * Military Scan Animation System
 * Handles radar sweeps, scan effects, and element appearance animations
 */
class MilitaryScanSystem {
    constructor() {
        this.scanQueue = [];
        this.isScanning = false;
        this.scanObserver = null;
        this.config = {
            scanSpeed: 2000, // 2 seconds per scan
            scanDelay: 500,  // Delay between scans
            enableAutoScan: true,
            scanOnAppear: true
        };
    }

    /**
     * Initialize the scan system
     */
    init() {
        console.log('Initializing Military Scan System...');
        
        // Set up intersection observer for auto-scanning new elements
        if (this.config.scanOnAppear) {
            this.setupIntersectionObserver();
        }
        
        // Apply scan effects to existing elements
        this.scanExistingElements();
        
        console.log('Military Scan System initialized');
    }

    /**
     * Set up intersection observer to scan elements as they appear
     */
    setupIntersectionObserver() {
        this.scanObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !entry.target.hasAttribute('data-scanned')) {
                    this.queueElementForScan(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '50px'
        });

        // Observe all military elements
        document.querySelectorAll('[class*="military-"]').forEach(element => {
            this.scanObserver.observe(element);
        });
    }

    /**
     * Apply scan effects to existing elements
     */
    scanExistingElements() {
        // Add scan effects to buttons
        document.querySelectorAll('.military-button').forEach(button => {
            this.addHoverScanEffect(button);
        });

        // Add continuous scan to critical elements
        document.querySelectorAll('.military-critical-pulse').forEach(element => {
            this.addContinuousScan(element);
        });

        // Add vertical scan to containers
        document.querySelectorAll('.military-container').forEach(container => {
            this.addVerticalScanEffect(container);
        });
    }

    /**
     * Queue an element for scanning
     */
    queueElementForScan(element) {
        if (!element.hasAttribute('data-scanned')) {
            this.scanQueue.push(element);
            element.setAttribute('data-scanned', 'queued');
            
            if (!this.isScanning) {
                this.processNextScan();
            }
        }
    }

    /**
     * Process the next element in the scan queue
     */
    processNextScan() {
        if (this.scanQueue.length === 0) {
            this.isScanning = false;
            return;
        }

        this.isScanning = true;
        const element = this.scanQueue.shift();
        
        if (element && element.isConnected) {
            this.performElementScan(element);
        }

        // Process next scan after delay
        setTimeout(() => {
            this.processNextScan();
        }, this.config.scanDelay);
    }

    /**
     * Perform scan animation on an element
     */
    performElementScan(element) {
        // Mark as scanned
        element.setAttribute('data-scanned', 'true');
        
        // Add scan appear animation
        element.classList.add('military-scan-appear');
        
        // Remove animation class after completion
        setTimeout(() => {
            element.classList.remove('military-scan-appear');
        }, 800);

        console.log('Scanned element:', element.tagName, element.className);
    }

    /**
     * Add hover scan effect to an element
     */
    addHoverScanEffect(element) {
        element.classList.add('military-scan-on-hover');
    }

    /**
     * Add continuous scan effect to an element
     */
    addContinuousScan(element) {
        element.classList.add('military-scan-continuous');
    }

    /**
     * Add vertical scan effect to an element
     */
    addVerticalScanEffect(element) {
        element.classList.add('military-vertical-scan');
    }

    /**
     * Add diagonal scan effect to an element
     */
    addDiagonalScanEffect(element) {
        element.classList.add('military-diagonal-scan');
    }

    /**
     * Add radar sweep effect to an element
     */
    addRadarSweepEffect(element) {
        element.classList.add('military-radar-sweep');
    }

    /**
     * Add targeting reticle to an element
     */
    addTargetingReticle(element) {
        element.classList.add('military-targeting-reticle');
    }

    /**
     * Add data stream effect to an element
     */
    addDataStreamEffect(element) {
        element.classList.add('military-data-stream');
    }

    /**
     * Trigger manual scan of an element
     */
    scanElement(element, scanType = 'default') {
        switch (scanType) {
            case 'radar':
                this.addRadarSweepEffect(element);
                break;
            case 'vertical':
                this.addVerticalScanEffect(element);
                break;
            case 'diagonal':
                this.addDiagonalScanEffect(element);
                break;
            case 'continuous':
                this.addContinuousScan(element);
                break;
            case 'targeting':
                this.addTargetingReticle(element);
                break;
            case 'datastream':
                this.addDataStreamEffect(element);
                break;
            default:
                this.performElementScan(element);
        }
    }

    /**
     * Remove scan effects from an element
     */
    removeScanEffects(element) {
        const scanClasses = [
            'military-scan-appear',
            'military-scan-on-hover',
            'military-scan-continuous',
            'military-vertical-scan',
            'military-diagonal-scan',
            'military-radar-sweep',
            'military-targeting-reticle',
            'military-data-stream'
        ];

        scanClasses.forEach(className => {
            element.classList.remove(className);
        });

        element.removeAttribute('data-scanned');
    }

    /**
     * Scan all elements of a specific type
     */
    scanElementsBySelector(selector, scanType = 'default') {
        document.querySelectorAll(selector).forEach(element => {
            this.scanElement(element, scanType);
        });
    }

    /**
     * Create a radar sweep overlay for the entire screen
     */
    createFullScreenRadarSweep() {
        const overlay = document.createElement('div');
        overlay.className = 'military-fullscreen-radar';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 9999;
            background: radial-gradient(circle at center, 
                transparent 0%, 
                rgba(0, 255, 65, 0.1) 30%, 
                transparent 60%);
            animation: radarSweep 4s linear infinite;
        `;

        document.body.appendChild(overlay);

        // Remove after animation
        setTimeout(() => {
            if (overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
            }
        }, 4000);
    }

    /**
     * Cleanup scan system
     */
    cleanup() {
        if (this.scanObserver) {
            this.scanObserver.disconnect();
            this.scanObserver = null;
        }

        this.scanQueue = [];
        this.isScanning = false;

        // Remove all scan effects
        document.querySelectorAll('[data-scanned]').forEach(element => {
            this.removeScanEffects(element);
        });
    }

    /**
     * Get scan system status
     */
    getStatus() {
        return {
            initialized: true,
            isScanning: this.isScanning,
            queueLength: this.scanQueue.length,
            config: this.config,
            scannedElements: document.querySelectorAll('[data-scanned="true"]').length
        };
    }
}

/**
 * Military Audio System
 * Handles tactical sound effects and voice feedback
 */
class MilitaryAudio {
    constructor() {
        this.initialized = false;
        this.enabled = true;
        this.volume = 0.5;
        this.sounds = new Map();
        this.audioContext = null;
        this.samples = {
            'boot': 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3', // Sci-fi boot
            'click': 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3', // Tactical click
            'alert': 'https://assets.mixkit.co/active_storage/sfx/2558/2558-preview.mp3', // Warning alert
            'success': 'https://assets.mixkit.co/active_storage/sfx/2563/2563-preview.mp3', // Confirmation
            'warning': 'https://assets.mixkit.co/active_storage/sfx/2559/2559-preview.mp3', // Subtle warning
            'scan': 'https://assets.mixkit.co/active_storage/sfx/2561/2561-preview.mp3'   // Radar scan
        };
    }

    /**
     * Initialize the audio system
     */
    async init() {
        if (this.initialized) return;

        try {
            // Audio context must be created after user interaction
            const initContext = () => {
                if (!this.audioContext) {
                    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                }
                this.initialized = true;
                window.removeEventListener('click', initContext);
                window.removeEventListener('keydown', initContext);
                console.log('Military Audio Context initialized');
            };

            window.addEventListener('click', initContext, { once: true });
            window.addEventListener('keydown', initContext, { once: true });
            
            // Pre-load audio elements
            Object.entries(this.samples).forEach(([name, url]) => {
                const audio = new Audio(url);
                audio.volume = this.volume;
                this.sounds.set(name, audio);
            });

            console.log('Military Audio System ready (waiting for interaction)');
        } catch (error) {
            console.error('Failed to initialize Military Audio:', error);
        }
    }

    /**
     * Play a sound effect
     */
    play(name, options = {}) {
        if (!this.enabled || !this.initialized) return;

        const sound = this.sounds.get(name);
        if (sound) {
            const vol = options.volume !== undefined ? options.volume : this.volume;
            sound.volume = vol;
            
            // Clone sound for overlapping playback if needed
            if (!sound.paused) {
                const clone = sound.cloneNode();
                clone.volume = vol;
                clone.play().catch(e => console.warn('Audio playback failed:', e));
            } else {
                sound.play().catch(e => console.warn('Audio playback failed:', e));
            }
        }
    }

    /**
     * Set master volume
     */
    setVolume(value) {
        this.volume = Math.max(0, Math.min(1, value));
        this.sounds.forEach(sound => {
            sound.volume = this.volume;
        });
        console.log(`Audio volume set to ${Math.round(this.volume * 100)}%`);
    }

    /**
     * Enable/disable audio
     */
    toggle(enabled = null) {
        if (enabled === null) {
            this.enabled = !this.enabled;
        } else {
            this.enabled = enabled;
        }
        
        if (!this.enabled) {
            this.sounds.forEach(sound => {
                sound.pause();
                sound.currentTime = 0;
            });
        }
        
        return this.enabled;
    }

    /**
     * Get audio status
     */
    getStatus() {
        return {
            initialized: this.initialized,
            enabled: this.enabled,
            volume: this.volume,
            samplesCount: this.sounds.size
        };
    }
}

// Initialize military system when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Detect if we are on the animation page or the main index page
    const isAnimationPage = window.location.pathname.includes('animation') ||
                            document.querySelector('.animation-container') !== null;

    // Create global military system instance with standard naming convention
    window.militarySystem = new MilitarySystem();

    // IMPORTANT: Disable the full-screen HUD overlay on the index page
    // The HUD (TIME DATA, POSITION DATA, classification banners, status bar)
    // is designed for the animation/video page. On the index page, it overlaps
    // with the main 3-column layout making the UI unusable.
    if (!isAnimationPage) {
        window.militarySystem.config.hud.enabled = false;
        window.militarySystem.config.hud.showCoordinates = false;
        window.militarySystem.config.hud.showTime = false;
        window.militarySystem.config.hud.showClassification = false;
        window.militarySystem.config.hud.showStatusBar = false;
    }

    window.MilitaryUtils = MilitaryUtils;
    window.MilitaryHUD = MilitaryHUD;
    window.MilitaryScanSystem = new MilitaryScanSystem();
    window.MilitaryProgressSystem = new MilitaryProgressSystem();
    window.MilitaryGlitchSystem = new MilitaryGlitchSystem();
    window.MilitaryAudio = new MilitaryAudio();

    // Attach sub-systems to the main system
    window.militarySystem.scan = window.MilitaryScanSystem;
    window.militarySystem.progress = window.MilitaryProgressSystem;
    window.militarySystem.glitch = window.MilitaryGlitchSystem;
    window.militarySystem.audio = window.MilitaryAudio;

    // Initialize the systems
    window.militarySystem.init();
    window.MilitaryScanSystem.init();
    window.MilitaryGlitchSystem.init();
    window.MilitaryAudio.init();
    
    // Legacy support for uppercase MilitarySystem
    window.MilitarySystem = window.militarySystem;
    
    // Add global helper functions for testing
    window.setClassification = (level) => {
        if (window.militarySystem && window.militarySystem.hud) {
            return window.militarySystem.hud.setClassification(level);
        }
        console.error('Military system not initialized');
        return false;
    };
    
    window.cycleClassification = () => {
        if (window.MilitarySystem && window.MilitarySystem.hud) {
            return window.MilitarySystem.hud.cycleClassification();
        }
        console.error('Military system not initialized');
        return null;
    };
    
    window.getClassificationInfo = () => {
        if (window.MilitarySystem && window.MilitarySystem.hud) {
            return window.MilitarySystem.hud.getClassificationInfo();
        }
        console.error('Military system not initialized');
        return null;
    };

    // Add scan system helper functions
    window.scanElement = (selector, scanType = 'default') => {
        if (window.MilitaryScanSystem) {
            const element = document.querySelector(selector);
            if (element) {
                window.MilitaryScanSystem.scanElement(element, scanType);
            }
        }
    };

    window.scanAllElements = (selector, scanType = 'default') => {
        if (window.MilitaryScanSystem) {
            window.MilitaryScanSystem.scanElementsBySelector(selector, scanType);
        }
    };

    window.fullScreenRadar = () => {
        if (window.MilitaryScanSystem) {
            window.MilitaryScanSystem.createFullScreenRadarSweep();
        }
    };

    // Add progress system helper functions
    window.createProgressBar = (container, options) => {
        if (window.MilitaryProgressSystem) {
            return window.MilitaryProgressSystem.createProgressBar(container, options);
        }
    };

    window.updateProgress = (id, value, label) => {
        if (window.MilitaryProgressSystem) {
            return window.MilitaryProgressSystem.updateProgress(id, value, label);
        }
    };

    window.createSpinner = (container, options) => {
        if (window.MilitaryProgressSystem) {
            return window.MilitaryProgressSystem.createSpinner(container, options);
        }
    };

    window.createStatusIndicator = (container, options) => {
        if (window.MilitaryProgressSystem) {
            return window.MilitaryProgressSystem.createStatusIndicator(container, options);
        }
    };

    window.updateStatus = (id, status, label) => {
        if (window.MilitaryProgressSystem) {
            return window.MilitaryProgressSystem.updateStatus(id, status, label);
        }
    };

    // Add glitch system helper functions
    window.triggerGlitch = (selector, glitchType = 'text', duration = 300) => {
        if (window.MilitaryGlitchSystem) {
            const element = document.querySelector(selector);
            if (element) {
                window.MilitaryGlitchSystem.applyGlitchEffect(element, glitchType, duration);
            }
        }
    };

    window.triggerScreenGlitch = (intensity = 'normal') => {
        if (window.MilitaryGlitchSystem) {
            window.MilitaryGlitchSystem.triggerScreenGlitch(intensity);
        }
    };

    window.triggerSystemMalfunction = (duration = 3000) => {
        if (window.MilitaryGlitchSystem) {
            window.MilitaryGlitchSystem.triggerSystemMalfunction(duration);
        }
    };

    window.applyTransition = (selector, transitionType = 'slide-left') => {
        if (window.MilitaryGlitchSystem) {
            const element = document.querySelector(selector);
            if (element) {
                window.MilitaryGlitchSystem.applyTransition(element, transitionType);
            }
        }
    };

    window.toggleGlitchEffects = () => {
        if (window.MilitaryGlitchSystem) {
            return window.MilitaryGlitchSystem.toggleGlitch();
        }
    };
    
    console.log('Military Components loaded and initialized');
    console.log('Available global functions: setClassification(level), cycleClassification(), getClassificationInfo()');
    console.log('Scan functions: scanElement(selector, type), scanAllElements(selector, type), fullScreenRadar()');
    console.log('Progress functions: createProgressBar(container, options), updateProgress(id, value, label)');
    console.log('Status functions: createStatusIndicator(container, options), updateStatus(id, status, label)');
    console.log('Glitch functions: triggerGlitch(selector, type, duration), triggerScreenGlitch(intensity), triggerSystemMalfunction(duration)');
    console.log('Transition functions: applyTransition(selector, type), toggleGlitchEffects()');
});

/**
 * Military HUD (Heads-Up Display) System
 * Manages all HUD elements including status bar, coordinates, time, and classification banners
 */
class MilitaryHUD {
    constructor() {
        this.initialized = false;
        this.updateInterval = null;
        this.elements = {
            statusBar: null,
            coordinateDisplay: null,
            timeDisplay: null,
            classificationBanner: null,
            bottomClassificationBanner: null
        };
        
        this.config = {
            updateInterval: 1000, // 1 second
            showCoordinates: true,
            showTime: true,
            showClassification: true,
            showStatusBar: true,
            classification: 'UNCLASSIFIED'
        };
        
        this.status = {
            system: 'OPERATIONAL',
            network: 'CONNECTED',
            security: 'SECURE',
            lastUpdate: new Date()
        };
        
        // Current coordinates (will be updated from map interactions)
        this.coordinates = {
            lat: 48.8566,
            lon: 2.3522,
            elevation: 35,
            accuracy: '±3m'
        };
    }

    /**
     * Initialize the HUD system
     */
    init() {
        if (this.initialized) {
            console.warn('MilitaryHUD already initialized');
            return;
        }

        console.log('Initializing Military HUD...');
        
        try {
            this.createHUDContainer();
            this.createStatusBar();
            this.createCoordinateDisplay();
            this.createTimeDisplay();
            this.createClassificationBanners();
            this.startUpdateLoop();
            
            this.initialized = true;
            console.log('Military HUD initialized successfully');
        } catch (error) {
            console.error('Failed to initialize Military HUD:', error);
            this.cleanup();
        }
    }

    /**
     * Create the main HUD container
     */
    createHUDContainer() {
        // Remove existing HUD if present
        const existingHUD = document.getElementById('military-hud');
        if (existingHUD) {
            existingHUD.remove();
        }

        const hudContainer = document.createElement('div');
        hudContainer.id = 'military-hud';
        hudContainer.className = 'military-hud-container';
        hudContainer.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 1000;
            font-family: var(--military-font-primary, 'Orbitron', 'Courier New', monospace);
            color: var(--military-text, #00ff41);
        `;

        document.body.appendChild(hudContainer);
        this.hudContainer = hudContainer;
    }

    /**
     * Create the system status bar
     */
    createStatusBar() {
        if (!this.config.showStatusBar) return;

        // Check if we're on the animation page
        const isAnimationPage = window.location.pathname.includes('animation.html') || 
                               document.getElementById('mapid') !== null;

        const statusBar = document.createElement('div');
        statusBar.id = 'military-status-bar';
        statusBar.className = 'military-status-bar';
        
        // Position above the map on animation page, centered on other pages
        const statusBarStyles = isAnimationPage ? `
            position: fixed;
            top: 5px;
            left: 0;
            width: 50%;
            background: rgba(26, 77, 58, 0.85);
            border: 1px solid var(--military-text, #00ff41);
            padding: 4px 10px;
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            clip-path: polygon(5px 0%, calc(100% - 5px) 0%, 100% 100%, 0% 100%);
            backdrop-filter: blur(3px);
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 8px;
            justify-content: center;
            z-index: 998;
            opacity: 0.9;
            box-sizing: border-box;
        ` : `
            position: absolute;
            top: 10px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(26, 77, 58, 0.9);
            border: 1px solid var(--military-text, #00ff41);
            padding: 8px 20px;
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            clip-path: polygon(10px 0%, calc(100% - 10px) 0%, 100% 100%, 0% 100%);
            backdrop-filter: blur(5px);
            pointer-events: auto;
            display: flex;
            align-items: center;
            gap: 15px;
            min-width: 600px;
            justify-content: center;
        `;
        
        statusBar.style.cssText = statusBarStyles;

        // Initialize detailed status
        this.initializeDetailedStatus();
        this.updateStatusBar(statusBar);
        this.hudContainer.appendChild(statusBar);
        this.elements.statusBar = statusBar;
    }

    /**
     * Initialize detailed system status
     */
    initializeDetailedStatus() {
        // Enhanced status with more detailed information
        this.status = {
            system: 'OPERATIONAL',
            network: 'CONNECTED',
            security: 'SECURE',
            power: 'NOMINAL',
            temperature: 'NORMAL',
            memory: this.getMemoryUsage(),
            connectivity: this.getConnectivityStatus(),
            lastUpdate: new Date(),
            alerts: []
        };

        // Simulate some realistic status variations
        this.simulateStatusVariations();
    }

    /**
     * Simulate realistic status variations
     */
    simulateStatusVariations() {
        setInterval(() => {
            // Simulate memory usage changes
            this.status.memory = this.getMemoryUsage();
            
            // Simulate occasional network fluctuations
            if (Math.random() < 0.05) { // 5% chance
                this.status.network = 'UNSTABLE';
                setTimeout(() => {
                    this.status.network = 'CONNECTED';
                }, 2000);
            }
            
            // Simulate temperature variations
            const temps = ['NORMAL', 'ELEVATED', 'HIGH'];
            if (Math.random() < 0.1) { // 10% chance
                this.status.temperature = temps[Math.floor(Math.random() * temps.length)];
                setTimeout(() => {
                    this.status.temperature = 'NORMAL';
                }, 5000);
            }
        }, 10000); // Check every 10 seconds
    }

    /**
     * Get simulated memory usage
     */
    getMemoryUsage() {
        const usage = 45 + Math.random() * 30; // 45-75% usage
        return `${usage.toFixed(1)}%`;
    }

    /**
     * Get connectivity status
     */
    getConnectivityStatus() {
        // Simulate network latency
        const latency = 15 + Math.random() * 50; // 15-65ms
        return `${latency.toFixed(0)}ms`;
    }

    /**
     * Update status bar content
     */
    updateStatusBar(statusBar) {
        const statusItems = [
            { label: 'SYS', value: this.status.system, color: this.getStatusColor(this.status.system) },
            { label: 'NET', value: this.status.network, color: this.getStatusColor(this.status.network) },
            { label: 'SEC', value: this.status.security, color: this.getStatusColor(this.status.security) },
            { label: 'PWR', value: this.status.power, color: this.getStatusColor(this.status.power) },
            { label: 'TEMP', value: this.status.temperature, color: this.getStatusColor(this.status.temperature) },
            { label: 'MEM', value: this.status.memory, color: '#00ff41' },
            { label: 'PING', value: this.status.connectivity, color: '#00ff41' },
            { label: 'UPTIME', value: this.getUptime(), color: '#00ff41' }
        ];

        statusBar.innerHTML = statusItems.map(item => 
            `<span style="color: ${item.color};">${item.label}: ${item.value}</span>`
        ).join('<span style="color: #666; margin: 0 5px;">|</span>');

        // Add pulsing effect for critical statuses
        const criticalStatuses = ['ALERT', 'CRITICAL', 'DISCONNECTED', 'BREACH', 'HIGH'];
        const hasCritical = statusItems.some(item => criticalStatuses.includes(item.value));
        
        if (hasCritical) {
            statusBar.classList.add('military-pulse');
        } else {
            statusBar.classList.remove('military-pulse');
        }
    }

    /**
     * Get color for status value
     */
    getStatusColor(status) {
        const statusColors = {
            // System statuses
            'OPERATIONAL': '#00ff41',
            'MAINTENANCE': '#ffff00',
            'CRITICAL': '#ff0000',
            'OFFLINE': '#ff0000',
            
            // Network statuses
            'CONNECTED': '#00ff41',
            'UNSTABLE': '#ffff00',
            'DISCONNECTED': '#ff0000',
            
            // Security statuses
            'SECURE': '#00ff41',
            'ALERT': '#ff6b35',
            'BREACH': '#ff0000',
            
            // Power statuses
            'NOMINAL': '#00ff41',
            'LOW': '#ffff00',
            'CRITICAL': '#ff0000',
            
            // Temperature statuses
            'NORMAL': '#00ff41',
            'ELEVATED': '#ffff00',
            'HIGH': '#ff6b35',
            'CRITICAL': '#ff0000'
        };
        
        return statusColors[status] || '#00ff41';
    }

    /**
     * Create coordinate display
     */
    createCoordinateDisplay() {
        if (!this.config.showCoordinates) return;

        const coordDisplay = document.createElement('div');
        coordDisplay.id = 'military-coordinates';
        coordDisplay.className = 'military-coordinates';
        coordDisplay.style.cssText = `
            position: absolute;
            bottom: 60px;
            left: 20px;
            background: rgba(26, 77, 58, 0.95);
            border: 2px solid var(--military-text, #00ff41);
            padding: 12px 16px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            backdrop-filter: blur(5px);
            min-width: 220px;
            max-width: 280px;
            pointer-events: auto;
            font-family: var(--military-font-primary, 'Orbitron', 'Courier New', monospace);
            color: var(--military-text, #00ff41);
            box-shadow: 0 0 10px rgba(0, 255, 65, 0.3);
            clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
            z-index: 1001;
            transition: all 0.3s ease;
        `;

        // Add responsive behavior
        const updateResponsiveLayout = () => {
            if (window.innerWidth < 768) {
                // Mobile layout
                coordDisplay.style.fontSize = '10px';
                coordDisplay.style.padding = '8px 12px';
                coordDisplay.style.minWidth = '180px';
                coordDisplay.style.maxWidth = '220px';
                coordDisplay.style.bottom = '40px';
                coordDisplay.style.left = '10px';
            } else {
                // Desktop layout
                coordDisplay.style.fontSize = '11px';
                coordDisplay.style.padding = '12px 16px';
                coordDisplay.style.minWidth = '220px';
                coordDisplay.style.maxWidth = '280px';
                coordDisplay.style.bottom = '60px';
                coordDisplay.style.left = '20px';
            }
        };

        // Apply initial responsive layout
        updateResponsiveLayout();

        // Listen for window resize
        window.addEventListener('resize', updateResponsiveLayout);

        try {
            this.updateCoordinateDisplay(coordDisplay);
            this.hudContainer.appendChild(coordDisplay);
            this.elements.coordinateDisplay = coordDisplay;
            
            console.log('Military coordinate display created successfully');
        } catch (error) {
            console.error('Failed to create coordinate display:', error);
        }
    }

    /**
     * Update coordinate display content
     */
    updateCoordinateDisplay(coordDisplay) {
        const { lat, lon, elevation, accuracy } = this.coordinates;
        const mgrs = MilitaryUtils.convertToMGRS(lat, lon);
        const utm = MilitaryUtils.convertToUTM(lat, lon);
        const dms = MilitaryUtils.toDMS(lat, lon);
        
        // Calculate distance from origin (if set)
        const distance = this.calculateDistanceFromOrigin(lat, lon);
        const bearing = this.calculateBearingFromOrigin(lat, lon);

        coordDisplay.innerHTML = `
            <div style="margin-bottom: 6px; color: var(--military-accent, #ff6b35); font-weight: 900; border-bottom: 1px solid var(--military-accent, #ff6b35); padding-bottom: 2px;">POSITION DATA</div>
            <div style="margin-bottom: 2px;"><span style="color: #888;">LAT:</span> ${lat.toFixed(6)}°</div>
            <div style="margin-bottom: 2px;"><span style="color: #888;">LON:</span> ${lon.toFixed(6)}°</div>
            <div style="margin-bottom: 2px;"><span style="color: #888;">DMS:</span> ${dms.lat} ${dms.lon}</div>
            <div style="margin-bottom: 2px;"><span style="color: #888;">MGRS:</span> ${mgrs}</div>
            <div style="margin-bottom: 2px;"><span style="color: #888;">UTM:</span> ${utm.zone} ${utm.easting}E ${utm.northing}N</div>
            <div style="margin-bottom: 2px;"><span style="color: #888;">ELV:</span> ${elevation}m MSL</div>
            <div style="margin-bottom: 2px;"><span style="color: #888;">ACC:</span> ${accuracy}</div>
            ${distance ? `<div style="margin-bottom: 2px;"><span style="color: #888;">DIST:</span> ${distance}</div>` : ''}
            ${bearing ? `<div style="margin-bottom: 2px;"><span style="color: #888;">BRG:</span> ${bearing}</div>` : ''}
            <div style="margin-top: 4px; font-size: 10px; color: #666;">LAST UPDATE: ${new Date().toISOString().substring(11, 19)}Z</div>
        `;
    }

    /**
     * Calculate distance from origin point
     */
    calculateDistanceFromOrigin(lat, lon) {
        if (!this.originCoordinates) return null;
        
        const R = 6371000; // Earth's radius in meters
        const lat1Rad = this.originCoordinates.lat * Math.PI / 180;
        const lat2Rad = lat * Math.PI / 180;
        const deltaLatRad = (lat - this.originCoordinates.lat) * Math.PI / 180;
        const deltaLonRad = (lon - this.originCoordinates.lon) * Math.PI / 180;
        
        const a = Math.sin(deltaLatRad/2) * Math.sin(deltaLatRad/2) +
                  Math.cos(lat1Rad) * Math.cos(lat2Rad) *
                  Math.sin(deltaLonRad/2) * Math.sin(deltaLonRad/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        
        const distance = R * c;
        
        if (distance < 1000) {
            return `${distance.toFixed(0)}m`;
        } else {
            return `${(distance / 1000).toFixed(2)}km`;
        }
    }

    /**
     * Calculate bearing from origin point
     */
    calculateBearingFromOrigin(lat, lon) {
        if (!this.originCoordinates) return null;
        
        const lat1Rad = this.originCoordinates.lat * Math.PI / 180;
        const lat2Rad = lat * Math.PI / 180;
        const deltaLonRad = (lon - this.originCoordinates.lon) * Math.PI / 180;
        
        const y = Math.sin(deltaLonRad) * Math.cos(lat2Rad);
        const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) -
                  Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(deltaLonRad);
        
        const bearingRad = Math.atan2(y, x);
        const bearingDeg = (bearingRad * 180 / Math.PI + 360) % 360;
        
        return `${bearingDeg.toFixed(0)}°`;
    }

    /**
     * Set origin coordinates for distance/bearing calculations
     */
    setOriginCoordinates(lat, lon) {
        this.originCoordinates = { lat, lon };
        console.log('Origin coordinates set:', this.originCoordinates);
        
        // Update display immediately
        if (this.elements.coordinateDisplay) {
            this.updateCoordinateDisplay(this.elements.coordinateDisplay);
        }
    }

    /**
     * Refresh coordinate display manually
     */
    refreshCoordinateDisplay() {
        if (this.elements.coordinateDisplay) {
            this.updateCoordinateDisplay(this.elements.coordinateDisplay);
            console.log('Coordinate display refreshed');
        } else {
            console.warn('Coordinate display element not found');
        }
    }

    /**
     * Get current coordinate data
     */
    getCurrentCoordinates() {
        return {
            ...this.coordinates,
            mgrs: MilitaryUtils.convertToMGRS(this.coordinates.lat, this.coordinates.lon),
            utm: MilitaryUtils.convertToUTM(this.coordinates.lat, this.coordinates.lon),
            dms: MilitaryUtils.toDMS(this.coordinates.lat, this.coordinates.lon),
            origin: this.originCoordinates
        };
    }

    /**
     * Create time display (ZULU time)
     */
    createTimeDisplay() {
        if (!this.config.showTime) return;

        // Check if we're on the animation page
        const isAnimationPage = window.location.pathname.includes('animation.html') || 
                               document.getElementById('mapid') !== null;

        const timeDisplay = document.createElement('div');
        timeDisplay.id = 'military-time';
        timeDisplay.className = 'military-time';
        
        // Position differently on animation page to avoid interfering with map/text area
        const timeDisplayStyles = isAnimationPage ? `
            position: fixed;
            top: 50%;
            left: 10px;
            transform: translateY(-50%);
            background: rgba(26, 77, 58, 0.8);
            border: 1px solid var(--military-text, #00ff41);
            padding: 8px 12px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            backdrop-filter: blur(5px);
            text-align: center;
            min-width: 100px;
            pointer-events: none;
            z-index: 999;
            opacity: 0.8;
            max-width: 120px;
        ` : `
            position: absolute;
            top: 20px;
            right: 20px;
            background: rgba(26, 77, 58, 0.9);
            border: 1px solid var(--military-text, #00ff41);
            padding: 12px 16px;
            font-size: 14px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            backdrop-filter: blur(5px);
            text-align: center;
            min-width: 120px;
            pointer-events: auto;
        `;
        
        timeDisplay.style.cssText = timeDisplayStyles;

        this.updateTimeDisplay(timeDisplay);
        this.hudContainer.appendChild(timeDisplay);
        this.elements.timeDisplay = timeDisplay;
    }

    /**
     * Update time display content
     */
    updateTimeDisplay(timeDisplay) {
        const now = new Date();
        
        // ZULU (UTC) time
        const zuluTime = now.toISOString().substring(11, 19) + 'Z';
        const zuluDate = now.toISOString().substring(0, 10);
        
        // Local time
        const localTime = now.toLocaleTimeString('en-US', { 
            hour12: false, 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        });
        
        // Julian day
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const julianDay = Math.floor((now - startOfYear) / (24 * 60 * 60 * 1000)) + 1;
        
        // Military time format (24-hour)
        const militaryTime = now.toISOString().substring(11, 16).replace(':', '');
        
        // Day of week
        const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const dayOfWeek = dayNames[now.getDay()];
        
        // Time zone offset
        const tzOffset = -now.getTimezoneOffset();
        const tzHours = Math.floor(Math.abs(tzOffset) / 60);
        const tzMinutes = Math.abs(tzOffset) % 60;
        const tzSign = tzOffset >= 0 ? '+' : '-';
        const timeZone = `UTC${tzSign}${tzHours.toString().padStart(2, '0')}:${tzMinutes.toString().padStart(2, '0')}`;

        timeDisplay.innerHTML = `
            <div style="color: var(--military-accent, #ff6b35); font-size: 10px; margin-bottom: 4px; font-weight: 900; border-bottom: 1px solid var(--military-accent, #ff6b35); padding-bottom: 2px;">TIME DATA</div>
            <div style="font-size: 16px; margin-bottom: 3px; font-weight: 900;">${zuluTime}</div>
            <div style="font-size: 10px; margin-bottom: 2px; color: #888;">ZULU (UTC)</div>
            <div style="font-size: 12px; margin-bottom: 2px;">${militaryTime}H</div>
            <div style="font-size: 10px; margin-bottom: 2px; color: #888;">MILITARY</div>
            <div style="font-size: 11px; margin-bottom: 2px;">${localTime}</div>
            <div style="font-size: 9px; margin-bottom: 3px; color: #888;">${timeZone}</div>
            <div style="font-size: 10px; margin-bottom: 1px;">${dayOfWeek} ${zuluDate}</div>
            <div style="font-size: 9px; color: #666;">DAY ${julianDay.toString().padStart(3, '0')}</div>
        `;
    }

    /**
     * Create classification banners
     */
    createClassificationBanners() {
        if (!this.config.showClassification) return;

        // Check if we're on the animation page
        const isAnimationPage = window.location.pathname.includes('animation.html') || 
                               document.getElementById('mapid') !== null;
        
        // If on animation page, wait for intro to finish before showing banners
        if (isAnimationPage) {
            this.waitForAnimationIntro(() => {
                this.createClassificationBannersInternal(isAnimationPage);
            });
            return;
        }
        
        this.createClassificationBannersInternal(isAnimationPage);
    }

    /**
     * Wait for animation intro to complete before showing classification banners
     */
    waitForAnimationIntro(callback) {
        const introOverlay = document.getElementById('intro-overlay');
        if (!introOverlay) {
            // No intro overlay, create banners immediately
            callback();
            return;
        }

        // Check if intro is already hidden
        if (introOverlay.classList.contains('hidden') || introOverlay.style.display === 'none') {
            callback();
            return;
        }

        // Wait for intro to be hidden
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && 
                    (mutation.attributeName === 'class' || mutation.attributeName === 'style')) {
                    if (introOverlay.classList.contains('hidden') || introOverlay.style.display === 'none') {
                        observer.disconnect();
                        // Wait a bit more for the fade-out animation to complete
                        setTimeout(callback, 2500);
                    }
                }
            });
        });

        observer.observe(introOverlay, {
            attributes: true,
            attributeFilter: ['class', 'style']
        });

        // Fallback timeout in case observer doesn't work
        setTimeout(() => {
            observer.disconnect();
            callback();
        }, 10000);
    }

    /**
     * Internal method to create classification banners
     */
    createClassificationBannersInternal(isAnimationPage = false) {

        // Top banner - make it much more discrete on animation page
        const topBanner = document.createElement('div');
        topBanner.id = 'military-classification-top';
        topBanner.className = 'military-classification-banner';
        
        // Adjust styling based on page type
        const topBannerStyles = isAnimationPage ? `
            position: fixed;
            top: 5px;
            right: 5px;
            width: auto;
            max-width: 200px;
            background: rgba(255, 107, 53, 0.7);
            color: #000;
            text-align: center;
            padding: 2px 8px;
            font-size: 8px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            z-index: 998;
            pointer-events: none;
            opacity: 0.6;
            border-radius: 2px;
            backdrop-filter: blur(3px);
        ` : `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            background: var(--military-accent, #ff6b35);
            color: #000;
            text-align: center;
            padding: 4px 0;
            font-size: 12px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 2px;
            z-index: 9999;
            pointer-events: none;
            opacity: 0.9;
        `;
        
        topBanner.style.cssText = topBannerStyles;

        // Bottom banner - make it much more discrete on animation page
        const bottomBanner = document.createElement('div');
        bottomBanner.id = 'military-classification-bottom';
        bottomBanner.className = 'military-classification-banner';
        
        const bottomBannerStyles = isAnimationPage ? `
            position: fixed;
            bottom: 5px;
            left: 5px;
            width: auto;
            max-width: 200px;
            background: rgba(255, 107, 53, 0.7);
            color: #000;
            text-align: center;
            padding: 2px 8px;
            font-size: 8px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            z-index: 998;
            pointer-events: none;
            opacity: 0.6;
            border-radius: 2px;
            backdrop-filter: blur(3px);
        ` : `
            position: fixed;
            bottom: 0;
            left: 0;
            width: 100%;
            background: var(--military-accent, #ff6b35);
            color: #000;
            text-align: center;
            padding: 4px 0;
            font-size: 12px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 2px;
            z-index: 9999;
            pointer-events: none;
            opacity: 0.9;
        `;
        
        bottomBanner.style.cssText = bottomBannerStyles;

        this.updateClassificationBanners(topBanner, bottomBanner);
        
        this.hudContainer.appendChild(topBanner);
        this.hudContainer.appendChild(bottomBanner);
        
        this.elements.classificationBanner = topBanner;
        this.elements.bottomClassificationBanner = bottomBanner;
    }

    /**
     * Update classification banners content
     */
    updateClassificationBanners(topBanner, bottomBanner) {
        const classification = this.config.classification;
        const classificationData = this.getClassificationData(classification);
        
        // Update banner content with additional markings
        const bannerText = `${classification}${classificationData.marking ? ' // ' + classificationData.marking : ''}`;
        topBanner.textContent = bannerText;
        bottomBanner.textContent = bannerText;

        // Remove existing classification classes
        const classificationClasses = [
            'military-classification-unclassified',
            'military-classification-fouo', 
            'military-classification-confidential',
            'military-classification-secret',
            'military-classification-topsecret',
            'military-classification-topsecret-sci'
        ];
        
        classificationClasses.forEach(cls => {
            topBanner.classList.remove(cls);
            bottomBanner.classList.remove(cls);
        });

        // Apply classification-specific styling
        topBanner.style.background = classificationData.color;
        bottomBanner.style.background = classificationData.color;
        topBanner.style.color = classificationData.textColor;
        bottomBanner.style.color = classificationData.textColor;
        
        // Add classification-specific CSS class
        const cssClass = this.getClassificationCSSClass(classification);
        if (cssClass) {
            topBanner.classList.add(cssClass);
            bottomBanner.classList.add(cssClass);
        }
        
        // Add blinking effect for higher classifications
        if (classificationData.blink) {
            topBanner.classList.add('military-classification-blink');
            bottomBanner.classList.add('military-classification-blink');
        } else {
            topBanner.classList.remove('military-classification-blink');
            bottomBanner.classList.remove('military-classification-blink');
        }
        
        // Add border for emphasis on higher classifications
        if (classificationData.border) {
            topBanner.style.border = `2px solid ${classificationData.borderColor}`;
            bottomBanner.style.border = `2px solid ${classificationData.borderColor}`;
        } else {
            topBanner.style.border = 'none';
            bottomBanner.style.border = 'none';
        }
    }

    /**
     * Get CSS class name for classification level
     */
    getClassificationCSSClass(classification) {
        const classMap = {
            'UNCLASSIFIED': 'military-classification-unclassified',
            'FOUO': 'military-classification-fouo',
            'CONFIDENTIAL': 'military-classification-confidential',
            'SECRET': 'military-classification-secret',
            'TOP SECRET': 'military-classification-topsecret',
            'TOP SECRET//SCI': 'military-classification-topsecret-sci',
            'CLASSIFIED': 'military-classification-secret'
        };
        
        return classMap[classification] || null;
    }

    /**
     * Get classification data including colors and special markings
     */
    getClassificationData(classification) {
        const classificationLevels = {
            'UNCLASSIFIED': {
                color: '#00ff41',
                textColor: '#000000',
                marking: null,
                blink: false,
                border: false,
                borderColor: null
            },
            'FOUO': { // For Official Use Only
                color: '#00ff88',
                textColor: '#000000',
                marking: 'FOR OFFICIAL USE ONLY',
                blink: false,
                border: false,
                borderColor: null
            },
            'CONFIDENTIAL': {
                color: '#0066ff',
                textColor: '#ffffff',
                marking: null,
                blink: false,
                border: true,
                borderColor: '#ffffff'
            },
            'SECRET': {
                color: '#ff6b35',
                textColor: '#000000',
                marking: null,
                blink: false,
                border: true,
                borderColor: '#000000'
            },
            'TOP SECRET': {
                color: '#ff0000',
                textColor: '#ffffff',
                marking: null,
                blink: true,
                border: true,
                borderColor: '#ffffff'
            },
            'TOP SECRET//SCI': {
                color: '#ff0000',
                textColor: '#ffff00',
                marking: 'SENSITIVE COMPARTMENTED INFORMATION',
                blink: true,
                border: true,
                borderColor: '#ffff00'
            },
            'CLASSIFIED': {
                color: '#ffaa00',
                textColor: '#000000',
                marking: null,
                blink: false,
                border: true,
                borderColor: '#000000'
            }
        };
        
        return classificationLevels[classification] || classificationLevels['UNCLASSIFIED'];
    }

    /**
     * Set classification level with validation
     */
    setClassification(level) {
        const validLevels = [
            'UNCLASSIFIED', 
            'FOUO', 
            'CONFIDENTIAL', 
            'SECRET', 
            'TOP SECRET', 
            'TOP SECRET//SCI',
            'CLASSIFIED'
        ];
        
        const upperLevel = level.toUpperCase();
        if (validLevels.includes(upperLevel)) {
            const previousLevel = this.config.classification;
            this.config.classification = upperLevel;
            
            if (this.elements.classificationBanner && this.elements.bottomClassificationBanner) {
                this.updateClassificationBanners(
                    this.elements.classificationBanner,
                    this.elements.bottomClassificationBanner
                );
            }
            
            // Log classification change
            console.log(`Classification level changed from ${previousLevel} to ${upperLevel}`);
            
            // Show notification for classification changes
            if (window.MilitarySystem && window.MilitarySystem.showNotification) {
                const classData = this.getClassificationData(upperLevel);
                const notificationType = classData.requiresSpecialHandling ? 'warning' : 'info';
                window.MilitarySystem.showNotification(
                    `Classification set to ${upperLevel}`,
                    notificationType,
                    3000
                );
            }
            
            // Update system status if classification is high
            if (['SECRET', 'TOP SECRET', 'TOP SECRET//SCI'].includes(upperLevel)) {
                this.updateStatus('security', 'CLASSIFIED');
            } else {
                this.updateStatus('security', 'SECURE');
            }
            
            return true;
        } else {
            console.warn(`Invalid classification level: ${level}. Valid levels:`, validLevels);
            return false;
        }
    }

    /**
     * Cycle through classification levels (for testing/demo purposes)
     */
    cycleClassification() {
        const levels = ['UNCLASSIFIED', 'FOUO', 'CONFIDENTIAL', 'SECRET', 'TOP SECRET'];
        const currentIndex = levels.indexOf(this.config.classification);
        const nextIndex = (currentIndex + 1) % levels.length;
        
        this.setClassification(levels[nextIndex]);
        return levels[nextIndex];
    }

    /**
     * Get current classification level and details
     */
    getClassificationInfo() {
        const classification = this.config.classification;
        const data = this.getClassificationData(classification);
        
        return {
            level: classification,
            color: data.color,
            textColor: data.textColor,
            marking: data.marking,
            requiresSpecialHandling: ['SECRET', 'TOP SECRET', 'TOP SECRET//SCI'].includes(classification),
            isClassified: classification !== 'UNCLASSIFIED'
        };
    }

    /**
     * Start the update loop for dynamic elements
     */
    startUpdateLoop() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }

        this.updateInterval = setInterval(() => {
            this.updateDynamicElements();
        }, this.config.updateInterval);
    }

    /**
     * Update all dynamic HUD elements
     */
    updateDynamicElements() {
        if (!this.initialized) return;

        try {
            // Update time display
            if (this.elements.timeDisplay) {
                this.updateTimeDisplay(this.elements.timeDisplay);
            }

            // Update status bar
            if (this.elements.statusBar) {
                this.updateStatusBar(this.elements.statusBar);
            }

            // Update coordinates if they've changed
            if (this.elements.coordinateDisplay) {
                this.updateCoordinateDisplay(this.elements.coordinateDisplay);
            }

            this.status.lastUpdate = new Date();
        } catch (error) {
            console.error('Error updating HUD elements:', error);
        }
    }

    /**
     * Update coordinates from external source (e.g., map interaction)
     */
    updateCoordinates(lat, lon, elevation = null, accuracy = null) {
        // Validate coordinates
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            console.warn('Invalid coordinates provided to HUD:', lat, lon);
            return;
        }

        this.coordinates.lat = lat;
        this.coordinates.lon = lon;
        if (elevation !== null) this.coordinates.elevation = elevation;
        if (accuracy !== null) this.coordinates.accuracy = accuracy;

        console.log('HUD coordinates updated:', {
            lat: lat.toFixed(6),
            lon: lon.toFixed(6),
            mgrs: MilitaryUtils.convertToMGRS(lat, lon),
            utm: MilitaryUtils.convertToUTM(lat, lon)
        });

        // Immediately update coordinate display
        if (this.elements.coordinateDisplay) {
            this.updateCoordinateDisplay(this.elements.coordinateDisplay);
        } else {
            console.warn('Coordinate display element not found');
        }
    }

    /**
     * Update system status
     */
    updateStatus(statusType, value) {
        if (this.status.hasOwnProperty(statusType)) {
            this.status[statusType] = value;
        }
    }



    /**
     * Toggle HUD visibility
     */
    toggleVisibility() {
        if (this.hudContainer) {
            const isVisible = this.hudContainer.style.display !== 'none';
            this.hudContainer.style.display = isVisible ? 'none' : 'block';
            return !isVisible;
        }
        return false;
    }

    /**
     * Get system uptime
     */
    getUptime() {
        const startTime = window.militaryStartTime || Date.now();
        const uptime = Date.now() - startTime;
        const seconds = Math.floor(uptime / 1000) % 60;
        const minutes = Math.floor(uptime / 60000) % 60;
        const hours = Math.floor(uptime / 3600000);
        
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    /**
     * Get mission elapsed time (if mission start time is set)
     */
    getMissionTime() {
        if (!window.missionStartTime) return null;
        
        const elapsed = Date.now() - window.missionStartTime;
        const seconds = Math.floor(elapsed / 1000) % 60;
        const minutes = Math.floor(elapsed / 60000) % 60;
        const hours = Math.floor(elapsed / 3600000);
        const days = Math.floor(elapsed / 86400000);
        
        if (days > 0) {
            return `${days}D ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        } else {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    }

    /**
     * Set mission start time
     */
    setMissionStartTime(timestamp = null) {
        window.missionStartTime = timestamp || Date.now();
        console.log('Mission start time set:', new Date(window.missionStartTime).toISOString());
    }

    /**
     * Get various military time formats
     */
    getMilitaryTimeFormats() {
        const now = new Date();
        
        return {
            zulu: now.toISOString().substring(11, 19) + 'Z',
            military: now.toISOString().substring(11, 16).replace(':', '') + 'H',
            local: now.toLocaleTimeString('en-US', { hour12: false }),
            julian: this.getJulianDate(now),
            dtg: this.getDTG(now) // Date Time Group
        };
    }

    /**
     * Get Julian date
     */
    getJulianDate(date) {
        const startOfYear = new Date(date.getFullYear(), 0, 1);
        const julianDay = Math.floor((date - startOfYear) / (24 * 60 * 60 * 1000)) + 1;
        return julianDay.toString().padStart(3, '0');
    }

    /**
     * Get DTG (Date Time Group) format
     */
    getDTG(date) {
        const day = date.getUTCDate().toString().padStart(2, '0');
        const hours = date.getUTCHours().toString().padStart(2, '0');
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
                       'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const month = months[date.getUTCMonth()];
        const year = date.getUTCFullYear().toString().substring(2);
        
        return `${day}${hours}${minutes}Z ${month} ${year}`;
    }

    /**
     * Convert coordinates to MGRS format (enhanced approximation)
     */
    convertToMGRS(lat, lon) {
        // Enhanced MGRS conversion with better accuracy
        const zone = Math.floor((lon + 180) / 6) + 1;
        
        // UTM zone letter designation
        const latBands = 'CDEFGHJKLMNPQRSTUVWXX';
        const latIndex = Math.floor((lat + 80) / 8);
        const zoneLetter = latBands[Math.max(0, Math.min(latIndex, latBands.length - 1))];
        
        // Grid square identification (simplified)
        const gridSquares = ['AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AJ', 'AK',
                           'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BJ', 'BK'];
        const gridIndex = Math.floor((lat * lon + 180) / 10) % gridSquares.length;
        const gridSquare = gridSquares[Math.abs(gridIndex)];
        
        // Calculate easting and northing within grid square
        const easting = Math.floor(((lon + 180) % 6) * 100000 / 6);
        const northing = Math.floor(((lat + 90) % 8) * 100000 / 8);
        
        return `${zone}${zoneLetter}${gridSquare}${easting.toString().padStart(5, '0')}${northing.toString().padStart(5, '0')}`;
    }

    /**
     * Convert coordinates to UTM format (enhanced approximation)
     */
    convertToUTM(lat, lon) {
        // Enhanced UTM conversion with better accuracy
        const zone = Math.floor((lon + 180) / 6) + 1;
        const hemisphere = lat >= 0 ? 'N' : 'S';
        
        // More accurate UTM calculation
        const a = 6378137; // WGS84 semi-major axis
        const f = 1/298.257223563; // WGS84 flattening
        const k0 = 0.9996; // UTM scale factor
        
        // Convert to radians
        const latRad = lat * Math.PI / 180;
        const lonRad = lon * Math.PI / 180;
        const lonOriginRad = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180;
        
        // Simplified UTM calculation
        const N = a / Math.sqrt(1 - (2*f - f*f) * Math.sin(latRad) * Math.sin(latRad));
        const T = Math.tan(latRad) * Math.tan(latRad);
        const C = (2*f - f*f) / (1 - (2*f - f*f)) * Math.cos(latRad) * Math.cos(latRad);
        const A = Math.cos(latRad) * (lonRad - lonOriginRad);
        
        const M = a * ((1 - (2*f - f*f)/4 - 3*(2*f - f*f)*(2*f - f*f)/64) * latRad
                     - (3*(2*f - f*f)/8 + 3*(2*f - f*f)*(2*f - f*f)/32) * Math.sin(2*latRad)
                     + (15*(2*f - f*f)*(2*f - f*f)/256) * Math.sin(4*latRad));
        
        const easting = Math.round(k0 * N * (A + (1-T+C)*A*A*A/6) + 500000);
        const northing = Math.round(k0 * (M + N*Math.tan(latRad)*(A*A/2 + (5-T+9*C+4*C*C)*A*A*A*A/24)));
        
        // Adjust for southern hemisphere
        const finalNorthing = lat < 0 ? northing + 10000000 : northing;
        
        return `${zone}${hemisphere} ${easting} ${finalNorthing}`;
    }

    /**
     * Convert coordinates to DMS (Degrees, Minutes, Seconds) format
     */
    convertToDMS(lat, lon) {
        const convertCoordinate = (coord, isLatitude) => {
            const absolute = Math.abs(coord);
            const degrees = Math.floor(absolute);
            const minutes = Math.floor((absolute - degrees) * 60);
            const seconds = ((absolute - degrees - minutes / 60) * 3600).toFixed(2);
            const direction = isLatitude ? (coord >= 0 ? 'N' : 'S') : (coord >= 0 ? 'E' : 'W');
            
            return `${degrees.toString().padStart(2, '0')}°${minutes.toString().padStart(2, '0')}'${seconds.padStart(5, '0')}"${direction}`;
        };
        
        return {
            lat: convertCoordinate(lat, true),
            lon: convertCoordinate(lon, false),
            combined: `${convertCoordinate(lat, true)} ${convertCoordinate(lon, false)}`
        };
    }

    /**
     * Cleanup HUD elements
     */
    cleanup() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }

        if (this.hudContainer) {
            this.hudContainer.remove();
            this.hudContainer = null;
        }

        Object.keys(this.elements).forEach(key => {
            this.elements[key] = null;
        });

        this.initialized = false;
        console.log('Military HUD cleaned up');
    }

    /**
     * Get HUD status and configuration
     */
    getStatus() {
        return {
            initialized: this.initialized,
            visible: this.hudContainer ? this.hudContainer.style.display !== 'none' : false,
            config: { ...this.config },
            status: { ...this.status },
            coordinates: { ...this.coordinates },
            elements: Object.keys(this.elements).reduce((acc, key) => {
                acc[key] = this.elements[key] !== null;
                return acc;
            }, {})
        };
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MilitarySystem, MilitaryUtils, MilitaryHUD };
}