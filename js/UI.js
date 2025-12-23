/**
 * UI.js
 * HUD overlay system for the Interstellar Wormhole experience:
 * - Velocity indicator
 * - Location display (System A, Wormhole, System B)
 * - Proximity warnings
 * - Control hints
 * - Message prompts
 */

export class UIManager {
    constructor() {
        this.container = null;
        this.elements = {};
        this.messages = [];
        this.messageTimeout = null;
        
        // State
        this.currentLocation = 'System A';
        this.velocity = 0;
        this.isVisible = true;
        
        this.init();
    }
    
    /**
     * Initialize UI elements
     */
    init() {
        // Create main container
        this.container = document.createElement('div');
        this.container.id = 'game-ui';
        this.container.innerHTML = this.getUITemplate();
        document.body.appendChild(this.container);
        
        // Cache element references
        this.elements = {
            location: document.getElementById('ui-location'),
            locationName: document.getElementById('ui-location-name'),
            velocity: document.getElementById('ui-velocity'),
            velocityBar: document.getElementById('ui-velocity-bar'),
            velocityValue: document.getElementById('ui-velocity-value'),
            message: document.getElementById('ui-message'),
            messageText: document.getElementById('ui-message-text'),
            controls: document.getElementById('ui-controls'),
            compass: document.getElementById('ui-compass'),
            compassArrow: document.getElementById('ui-compass-arrow'),
            wormholeIndicator: document.getElementById('ui-wormhole-indicator'),
            wormholeDistance: document.getElementById('ui-wormhole-distance')
        };
        
        // Add styles
        this.addStyles();
    }
    
    /**
     * Get UI HTML template
     */
    getUITemplate() {
        return `
            <!-- Location Indicator (Top Left) -->
            <div id="ui-location" class="ui-panel ui-top-left">
                <div class="ui-label">LOCATION</div>
                <div id="ui-location-name" class="ui-value">Alpha Centauri</div>
            </div>
            
            <!-- Velocity Indicator (Bottom Left) -->
            <div id="ui-velocity" class="ui-panel ui-bottom-left">
                <div class="ui-label">VELOCITY</div>
                <div class="ui-velocity-container">
                    <div id="ui-velocity-bar" class="ui-bar">
                        <div class="ui-bar-fill"></div>
                    </div>
                    <div id="ui-velocity-value" class="ui-value">0 km/s</div>
                </div>
            </div>
            
            <!-- Compass / Direction (Top Center) -->
            <div id="ui-compass" class="ui-panel ui-top-center">
                <svg id="ui-compass-arrow" viewBox="0 0 50 50" width="40" height="40">
                    <circle cx="25" cy="25" r="20" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="1"/>
                    <polygon id="compass-pointer" points="25,8 30,25 25,22 20,25" fill="#4488ff"/>
                    <text x="25" y="48" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="8">N</text>
                </svg>
            </div>
            
            <!-- Wormhole Proximity (Top Right) -->
            <div id="ui-wormhole-indicator" class="ui-panel ui-top-right hidden">
                <div class="ui-label">WORMHOLE</div>
                <div id="ui-wormhole-distance" class="ui-value">--</div>
                <div class="ui-wormhole-icon">
                    <svg viewBox="0 0 40 40" width="30" height="30">
                        <circle cx="20" cy="20" r="15" fill="none" stroke="#4488ff" stroke-width="2" opacity="0.8"/>
                        <circle cx="20" cy="20" r="10" fill="none" stroke="#ff8844" stroke-width="1.5" opacity="0.6"/>
                        <circle cx="20" cy="20" r="5" fill="#4488ff" opacity="0.8"/>
                    </svg>
                </div>
            </div>
            
            <!-- Center Message -->
            <div id="ui-message" class="ui-center-message hidden">
                <div id="ui-message-text"></div>
            </div>
            
            <!-- Controls Help (Bottom Right) -->
            <div id="ui-controls" class="ui-panel ui-bottom-right">
                <div class="ui-label">CONTROLS</div>
                <div class="ui-controls-list">
                    <div class="ui-control-item"><span class="key">W</span> Forward</div>
                    <div class="ui-control-item"><span class="key">S</span> Backward</div>
                    <div class="ui-control-item"><span class="key">A</span><span class="key">D</span> Strafe</div>
                    <div class="ui-control-item"><span class="key">Q</span><span class="key">E</span> Roll</div>
                    <div class="ui-control-item"><span class="key">Space</span> Up</div>
                    <div class="ui-control-item"><span class="key">Shift</span> Down</div>
                </div>
            </div>
        `;
    }
    
    /**
     * Add CSS styles
     */
    addStyles() {
        const style = document.createElement('style');
        style.textContent = `
            #game-ui {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
                z-index: 100;
                font-family: 'Courier New', monospace;
                color: #fff;
            }
            
            .ui-panel {
                position: absolute;
                background: rgba(0, 0, 0, 0.5);
                border: 1px solid rgba(255, 255, 255, 0.2);
                padding: 12px 16px;
                backdrop-filter: blur(5px);
                border-radius: 4px;
            }
            
            .ui-top-left { top: 20px; left: 20px; }
            .ui-top-right { top: 20px; right: 20px; }
            .ui-bottom-left { bottom: 100px; left: 20px; }
            .ui-bottom-right { bottom: 100px; right: 20px; }
            .ui-top-center { top: 20px; left: 50%; transform: translateX(-50%); }
            
            .ui-label {
                font-size: 10px;
                color: rgba(255, 255, 255, 0.5);
                letter-spacing: 2px;
                margin-bottom: 4px;
            }
            
            .ui-value {
                font-size: 18px;
                color: #4488ff;
                font-weight: bold;
            }
            
            .ui-velocity-container {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .ui-bar {
                width: 100px;
                height: 8px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 4px;
                overflow: hidden;
            }
            
            .ui-bar-fill {
                height: 100%;
                width: 0%;
                background: linear-gradient(90deg, #4488ff, #ff8844);
                transition: width 0.1s ease;
            }
            
            .ui-center-message {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.7);
                border: 2px solid #4488ff;
                padding: 20px 40px;
                border-radius: 8px;
                text-align: center;
                animation: pulse 2s infinite;
            }
            
            .ui-center-message #ui-message-text {
                font-size: 16px;
                color: #fff;
                text-transform: uppercase;
                letter-spacing: 2px;
            }
            
            @keyframes pulse {
                0%, 100% { border-color: #4488ff; box-shadow: 0 0 10px rgba(68, 136, 255, 0.3); }
                50% { border-color: #ff8844; box-shadow: 0 0 20px rgba(255, 136, 68, 0.5); }
            }
            
            .ui-controls-list {
                font-size: 11px;
                color: rgba(255, 255, 255, 0.7);
            }
            
            .ui-control-item {
                margin: 4px 0;
            }
            
            .ui-control-item .key {
                display: inline-block;
                background: rgba(255, 255, 255, 0.2);
                padding: 2px 6px;
                border-radius: 3px;
                margin-right: 4px;
                font-size: 10px;
                min-width: 16px;
                text-align: center;
            }
            
            .ui-wormhole-icon {
                margin-top: 8px;
                display: flex;
                justify-content: center;
            }
            
            .ui-wormhole-icon svg {
                animation: wormhole-pulse 1.5s infinite;
            }
            
            @keyframes wormhole-pulse {
                0%, 100% { opacity: 1; transform: scale(1); }
                50% { opacity: 0.7; transform: scale(1.1); }
            }
            
            .hidden {
                display: none !important;
            }
            
            /* Location-specific styles */
            .location-wormhole .ui-value {
                color: #ff8844;
                animation: glow 1s infinite alternate;
            }
            
            .location-system-b .ui-value {
                color: #ff6644;
            }
            
            @keyframes glow {
                from { text-shadow: 0 0 5px #ff8844; }
                to { text-shadow: 0 0 15px #ff8844, 0 0 25px #ff4400; }
            }
            
            /* Wormhole approach warning */
            .wormhole-near {
                animation: warning-flash 0.5s infinite;
            }
            
            @keyframes warning-flash {
                0%, 100% { background: rgba(255, 136, 68, 0.3); border-color: #ff8844; }
                50% { background: rgba(255, 136, 68, 0.1); border-color: rgba(255, 136, 68, 0.5); }
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * Update location display
     * @param {string} location - 'solar_system_a', 'wormhole', 'solar_system_b'
     */
    setLocation(location) {
        this.currentLocation = location;

        const locationPanel = this.elements.location;
        const locationName = this.elements.locationName;

        // Remove all location classes
        locationPanel.classList.remove('location-wormhole', 'location-system-b');

        switch (location) {
            case 'launch':
                locationName.textContent = '🚀 BANGALORE, INDIA 🇮🇳';
                locationPanel.classList.add('location-wormhole');
                break;
            case 'solar_system_a':
                locationName.textContent = '⭐ Alpha Centauri';
                break;
            case 'entering_wormhole':
                locationName.textContent = '⚠ ENTERING WORMHOLE ⚠';
                locationPanel.classList.add('location-wormhole');
                break;
            case 'wormhole':
                locationName.textContent = '🌀 WORMHOLE TRANSIT 🌀';
                locationPanel.classList.add('location-wormhole');
                break;
            case 'exiting_wormhole':
                locationName.textContent = '✨ EXITING WORMHOLE ✨';
                locationPanel.classList.add('location-wormhole');
                break;
            case 'solar_system_b':
                locationName.textContent = '🕳️ Gargantua System';
                locationPanel.classList.add('location-system-b');
                break;
        }
    }
    
    /**
     * Update velocity display
     * @param {number} velocity - Normalized velocity (0-1)
     * @param {number} actualSpeed - Actual speed in km/s
     */
    setVelocity(velocity, actualSpeed = 0) {
        this.velocity = velocity;
        
        const fill = this.elements.velocityBar.querySelector('.ui-bar-fill');
        const value = this.elements.velocityValue;
        
        fill.style.width = `${velocity * 100}%`;
        value.textContent = `${Math.round(actualSpeed)} km/s`;
        
        // Change color based on velocity
        if (velocity > 0.8) {
            fill.style.background = 'linear-gradient(90deg, #ff4400, #ff0000)';
        } else if (velocity > 0.5) {
            fill.style.background = 'linear-gradient(90deg, #ff8844, #ff4400)';
        } else {
            fill.style.background = 'linear-gradient(90deg, #4488ff, #ff8844)';
        }
    }
    
    /**
     * Update compass direction
     * @param {number} angle - Rotation angle in radians
     */
    setCompassDirection(angle) {
        const pointer = document.getElementById('compass-pointer');
        if (pointer) {
            pointer.style.transform = `rotate(${angle * (180 / Math.PI)}deg)`;
            pointer.style.transformOrigin = '25px 25px';
        }
    }
    
    /**
     * Show/hide wormhole proximity indicator
     * @param {boolean} visible
     * @param {number} distance - Distance to wormhole
     */
    setWormholeProximity(visible, distance = 0) {
        const indicator = this.elements.wormholeIndicator;
        const distanceEl = this.elements.wormholeDistance;
        
        if (visible) {
            indicator.classList.remove('hidden');
            
            if (distance < 30) {
                indicator.classList.add('wormhole-near');
                distanceEl.textContent = 'IMMINENT';
            } else {
                indicator.classList.remove('wormhole-near');
                distanceEl.textContent = `${Math.round(distance)} km`;
            }
        } else {
            indicator.classList.add('hidden');
            indicator.classList.remove('wormhole-near');
        }
    }
    
    /**
     * Show a center message
     * @param {string} text - Message text
     * @param {number} duration - Duration in ms (0 for permanent)
     */
    showMessage(text, duration = 3000) {
        const message = this.elements.message;
        const messageText = this.elements.messageText;
        
        messageText.textContent = text;
        message.classList.remove('hidden');
        
        // Clear existing timeout
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
        }
        
        // Auto-hide after duration
        if (duration > 0) {
            this.messageTimeout = setTimeout(() => {
                message.classList.add('hidden');
            }, duration);
        }
    }
    
    /**
     * Hide the center message
     */
    hideMessage() {
        this.elements.message.classList.add('hidden');
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
        }
    }
    
    /**
     * Show controls help
     */
    showControls() {
        this.elements.controls.classList.remove('hidden');
    }
    
    /**
     * Hide controls help
     */
    hideControls() {
        this.elements.controls.classList.add('hidden');
    }
    
    /**
     * Toggle UI visibility
     */
    toggleVisibility() {
        this.isVisible = !this.isVisible;
        this.container.style.display = this.isVisible ? 'block' : 'none';
    }
    
    /**
     * Set overall UI visibility
     */
    setVisible(visible) {
        this.isVisible = visible;
        this.container.style.display = visible ? 'block' : 'none';
    }
    
    /**
     * Update UI each frame
     * @param {object} state - Current game state
     */
    update(state) {
        if (!this.isVisible) return;
        
        if (state.velocity !== undefined) {
            this.setVelocity(state.normalizedVelocity || 0, state.velocity);
        }
        
        if (state.compassAngle !== undefined) {
            this.setCompassDirection(state.compassAngle);
        }
        
        if (state.wormholeDistance !== undefined) {
            const showWormhole = state.wormholeDistance < 100 && state.location !== 'wormhole';
            this.setWormholeProximity(showWormhole, state.wormholeDistance);
        }
    }
    
    /**
     * Dispose UI elements
     */
    dispose() {
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
        }
    }
}
