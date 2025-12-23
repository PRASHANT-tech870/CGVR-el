/**
 * main.js
 * Main entry point for the Interstellar Wormhole Experience
 * 
 * Coordinates all modules:
 * - Scene setup and rendering
 * - Game state management
 * - Transitions between solar systems and wormhole
 * - Camera handling
 * - Input processing
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";
import { createSolarSystemA } from "./SolarSystem.js";
import { createExoticSystem } from "./ExoticSystem.js";
import { Wormhole } from "./Wormhole.js";
import { Spacecraft } from "./Spacecraft.js";
import { EffectsManager } from "./Effects.js";
import { AudioManager } from "./AudioManager.js";
import { UIManager } from "./UI.js";
import { EarthLaunch } from "./EarthLaunch.js";

/**
 * Game states
 */
const GameState = {
    LAUNCH: 'launch',
    SOLAR_SYSTEM_A: 'solar_system_a',
    ENTERING_WORMHOLE: 'entering_wormhole',
    WORMHOLE: 'wormhole',
    EXITING_WORMHOLE: 'exiting_wormhole',
    SOLAR_SYSTEM_B: 'solar_system_b'
};

/**
 * Main Game class
 */
class InterstellarExperience {
    constructor() {
        // Core Three.js
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        
        // Game components
        this.solarSystemA = null;
        this.solarSystemB = null;
        this.wormhole = null;
        this.spacecraft = null;
        this.effects = null;
        this.audio = null;
        this.ui = null;
        this.earthLaunch = null;
        
        // State
        this.gameState = GameState.LAUNCH;
        this.previousState = null;
        this.wormholeProgress = 0;
        
        // Timing
        this.clock = new THREE.Clock();
        this.deltaTime = 0;
        this.elapsedTime = 0;
        
        // Camera control
        this.cameraMode = 'follow'; // 'follow', 'cockpit', 'cinematic'
        this.cameraLerpSpeed = 5;
        this.targetCameraPosition = new THREE.Vector3();
        this.targetCameraLookAt = new THREE.Vector3();
        
        // Transition state
        this.transitionProgress = 0;
        this.isTransitioning = false;
        
        // Wormhole transit settings
        this.wormholeTransitDuration = 7.0; // 7 seconds of crazy effects
        this.wormholeTransitTime = 0;
        this.wormholeSpeedBoost = 4.0; // Speed multiplier in wormhole
        this.normalSpeed = 1.0;
        
        // Initialize
        this.init();
    }
    
    /**
     * Initialize the entire experience
     */
    init() {
        this.setupRenderer();
        this.setupScene();
        this.setupCamera();
        this.setupLighting();
        this.createGameObjects();
        this.setupEventListeners();
        this.setupAudioButton();
        
        // Start the game loop
        this.animate();
        
        // Start with launch sequence
        this.startLaunchSequence();
        
        console.log('Interstellar Wormhole Experience initialized');
    }
    
    /**
     * Start the epic Earth launch sequence
     */
    startLaunchSequence() {
        this.gameState = GameState.LAUNCH;
        this.ui.setLocation('launch');
        this.ui.showMessage('🚀 LAUNCHING FROM BANGALORE, INDIA 🇮🇳', 3000);
        
        // Start launch
        this.earthLaunch.startLaunch(this.spacecraft.group);
        
        // Start launch audio after user interaction
        setTimeout(() => {
            if (this.audio.initialized) {
                this.audio.startLaunchAudio();
            }
        }, 500);
    }
    
    /**
     * Setup WebGL renderer
     */
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        document.body.appendChild(this.renderer.domElement);
    }
    
    /**
     * Setup the main scene
     */
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000005);
        
        // Dynamic fog that changes based on location
        this.scene.fog = new THREE.FogExp2(0x000010, 0.002);
    }
    
    /**
     * Setup camera
     */
    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            2000
        );
        this.camera.position.set(0, 5, 100);
    }
    
    /**
     * Setup scene lighting
     */
    setupLighting() {
        // Ambient light for base illumination
        const ambient = new THREE.AmbientLight(0x111122, 0.3);
        this.scene.add(ambient);
        
        // Hemisphere light for subtle color variation
        const hemi = new THREE.HemisphereLight(0x4488ff, 0xff4400, 0.2);
        this.scene.add(hemi);
    }
    
    /**
     * Create all game objects
     */
    createGameObjects() {
        // Create Solar System A (starting location) with more planets - HIDDEN initially
        this.solarSystemA = createSolarSystemA();
        this.solarSystemA.setVisible(false); // Hidden during launch
        this.scene.add(this.solarSystemA.group);
        
        // Create Exotic System (destination with black holes, pulsars, etc.)
        this.solarSystemB = createExoticSystem();
        this.solarSystemB.setVisible(false);
        this.scene.add(this.solarSystemB.group);
        
        // Create Wormhole
        this.wormhole = new Wormhole({
            entryPosition: new THREE.Vector3(100, 0, -20),
            exitPosition: new THREE.Vector3(0, 0, -900),
            radius: 10,
            length: 250
        });
        this.scene.add(this.wormhole.group);
        
        // Create Spacecraft (white for visibility)
        this.spacecraft = new Spacecraft({
            position: new THREE.Vector3(0, 5, 80),
            maxSpeed: 60,
            thrustPower: 40
        });
        this.scene.add(this.spacecraft.group);
        
        // Create Earth Launch sequence
        this.earthLaunch = new EarthLaunch(this.scene, this.camera);
        
        // Create Effects Manager
        this.effects = new EffectsManager(this.renderer, this.scene, this.camera);
        
        // Create Audio Manager
        this.audio = new AudioManager(this.camera);
        
        // Create UI Manager
        this.ui = new UIManager();
        this.ui.setLocation('launch');
    }
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', () => this.onWindowResize());
        
        // Keyboard shortcuts
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        
        // Pointer lock for immersive control (optional)
        this.renderer.domElement.addEventListener('click', () => {
            // Could enable pointer lock here for mouse look
        });
    }
    
    /**
     * Setup audio button integration
     */
    setupAudioButton() {
        const audioBtn = document.getElementById('audio-btn');
        const info = document.getElementById('info');
        
        if (audioBtn) {
            audioBtn.addEventListener('click', async () => {
                // Initialize audio on first interaction
                if (!this.audio.initialized) {
                    await this.audio.init();
                }
                
                const isPlaying = this.audio.toggleMute();
                
                if (isPlaying) {
                    audioBtn.classList.remove('muted');
                    info.textContent = 'Audio: Playing';
                } else {
                    audioBtn.classList.add('muted');
                    info.textContent = 'Audio: Muted';
                }
            });
        }
    }
    
    /**
     * Handle keyboard input
     */
    onKeyDown(event) {
        switch (event.code) {
            case 'KeyC':
                // Cycle camera modes
                this.cycleCameraMode();
                break;
            case 'KeyH':
                // Toggle UI
                this.ui.toggleVisibility();
                break;
            case 'KeyR':
                // Reset position (debug)
                this.resetToStart();
                break;
        }
    }
    
    /**
     * Cycle through camera modes
     */
    cycleCameraMode() {
        const modes = ['follow', 'cockpit', 'cinematic'];
        const currentIndex = modes.indexOf(this.cameraMode);
        this.cameraMode = modes[(currentIndex + 1) % modes.length];
        
        this.ui.showMessage(`Camera: ${this.cameraMode.toUpperCase()}`, 2000);
    }
    
    /**
     * Reset spacecraft to starting position (or restart launch)
     */
    resetToStart() {
        // Stop any ongoing sequences
        if (this.earthLaunch.getIsActive()) {
            this.earthLaunch.complete();
        }
        this.wormhole.setPointCloudActive(false);
        
        // Reset to launch sequence
        this.solarSystemA.setVisible(false);
        this.solarSystemB.setVisible(false);
        this.effects.resetToNormal();
        
        // Restart launch!
        this.startLaunchSequence();
    }
    
    /**
     * Main game loop
     */
    animate() {
        requestAnimationFrame(() => this.animate());
        
        this.deltaTime = Math.min(this.clock.getDelta(), 0.1); // Cap delta time
        this.elapsedTime = this.clock.getElapsedTime();
        
        // Update all systems
        this.updateGameState();
        this.updateGameObjects();
        this.updateCamera();
        this.updateUI();
        this.updateAudio();
        
        // Render with effects
        this.effects.update(this.deltaTime);
        this.effects.render();
    }
    
    /**
     * Update game state based on spacecraft position
     */
    updateGameState() {
        const shipPos = this.spacecraft.getPosition();
        const prevState = this.gameState;
        
        switch (this.gameState) {
            case GameState.LAUNCH:
                // Update launch sequence
                const launchComplete = this.earthLaunch.update(this.deltaTime);
                
                // Add camera shake during launch
                const launchProgress = this.earthLaunch.getProgress();
                if (launchProgress > 0.1) {
                    this.effects.addCameraShake(0.1 + launchProgress * 0.3);
                }
                
                // Update UI with launch progress
                if (launchProgress < 0.3) {
                    this.ui.showMessage('🔥 IGNITION SEQUENCE 🔥', 0);
                } else if (launchProgress < 0.6) {
                    this.ui.showMessage('🚀 LIFTOFF! LEAVING EARTH! 🌍', 0);
                } else if (launchProgress < 0.9) {
                    this.ui.showMessage('⭐ EXITING ATMOSPHERE ⭐', 0);
                }
                
                if (launchComplete) {
                    this.completeLaunch();
                }
                break;
                
            case GameState.SOLAR_SYSTEM_A:
                // Normal speed in solar system
                this.spacecraft.setWormholeSpeedBoost(this.normalSpeed);
                
                // Check if approaching wormhole
                if (this.wormhole.isNearEntry(shipPos)) {
                    const dist = shipPos.distanceTo(this.wormhole.getEntryPosition());
                    
                    if (dist < this.wormhole.getEntryRadius()) {
                        this.enterWormhole();
                    } else if (dist < 50) {
                        this.ui.showMessage('⚠️ Approaching Wormhole — Press W to enter ⚠️', 0);
                    }
                } else {
                    this.ui.hideMessage();
                }
                break;
                
            case GameState.ENTERING_WORMHOLE:
                // Ramp up speed during entry
                const entryProgress = this.wormholeTransitTime / 1.5;
                this.spacecraft.setWormholeSpeedBoost(1.0 + entryProgress * (this.wormholeSpeedBoost - 1));
                
                this.wormholeTransitTime += this.deltaTime;
                this.wormholeProgress = Math.min(0.15, this.wormholeTransitTime / 1.5 * 0.15);
                
                // INTENSE effects during entry
                this.effects.setWormholeInterior(entryProgress);
                this.effects.addCameraShake(0.2 + entryProgress * 0.4);
                
                if (this.wormholeTransitTime > 1.5) {
                    this.gameState = GameState.WORMHOLE;
                    this.wormholeTransitTime = 0;
                    this.ui.setLocation('wormhole');
                    this.audio.updateForGameState('wormhole');
                    
                    // Activate CRAZY point cloud effect
                    this.wormhole.setPointCloudActive(true, 0.2);
                }
                break;
                
            case GameState.WORMHOLE:
                // Maximum speed in wormhole
                this.spacecraft.setWormholeSpeedBoost(this.wormholeSpeedBoost);
                
                // 7 seconds of CRAZY wormhole transit
                this.wormholeTransitTime += this.deltaTime;
                
                // Progress through wormhole
                const transitProgress = this.wormholeTransitTime / this.wormholeTransitDuration;
                this.wormholeProgress = 0.15 + transitProgress * 0.7;
                
                // CRAZY oscillating effects
                const effectIntensity = 0.8 + Math.sin(this.wormholeTransitTime * 5) * 0.2;
                this.effects.setWormholeInterior(effectIntensity);
                
                // Set point cloud intensity based on progress (builds up then down)
                const cloudIntensity = Math.sin(transitProgress * Math.PI); // 0 -> 1 -> 0
                this.wormhole.setPointCloudIntensity(cloudIntensity);
                
                // HEAVY camera shake with variation
                const shakeIntensity = 0.2 + cloudIntensity * 0.3 + Math.sin(this.wormholeTransitTime * 8) * 0.1;
                this.effects.addCameraShake(shakeIntensity);
                
                // Update spacecraft alignment
                const tangent = this.wormhole.getTangentAt(this.wormholeProgress);
                this.spacecraft.setAutoAlign(true, tangent.clone());
                
                // Dramatic messages
                if (transitProgress < 0.2) {
                    this.ui.showMessage('🌀 SPACETIME DISTORTION 🌀', 0);
                } else if (transitProgress < 0.5) {
                    this.ui.showMessage('⚡ TRAVERSING WORMHOLE ⚡', 0);
                } else if (transitProgress < 0.8) {
                    this.ui.showMessage('🔮 REALITY BENDING 🔮', 0);
                } else {
                    this.ui.showMessage('✨ APPROACHING EXIT ✨', 0);
                }
                
                // Check for exit after 7 seconds
                if (this.wormholeTransitTime >= this.wormholeTransitDuration) {
                    this.exitWormhole();
                }
                break;
                
            case GameState.EXITING_WORMHOLE:
                // Ramp down speed during exit
                const exitProgress = this.transitionProgress;
                this.spacecraft.setWormholeSpeedBoost(this.wormholeSpeedBoost - exitProgress * (this.wormholeSpeedBoost - 1));
                
                this.transitionProgress += this.deltaTime * 0.5;
                
                // Decrease effects during exit
                this.effects.setWormholeInterior(1 - exitProgress);
                this.effects.addCameraShake((1 - exitProgress) * 0.2);
                
                if (this.transitionProgress > 1) {
                    this.completeWormholeExit();
                }
                break;
                
            case GameState.SOLAR_SYSTEM_B:
                // Normal speed in exotic system
                this.spacecraft.setWormholeSpeedBoost(this.normalSpeed);
                break;
        }
        
        // Handle state change
        if (prevState !== this.gameState) {
            this.onStateChange(prevState, this.gameState);
        }
    }
    
    /**
     * Complete launch sequence and transition to solar system
     */
    completeLaunch() {
        this.gameState = GameState.SOLAR_SYSTEM_A;
        
        // Stop launch audio
        this.audio.stopLaunchAudio();
        
        // Show solar system
        this.solarSystemA.setVisible(true);
        
        // Position spacecraft in space
        this.spacecraft.setPosition(new THREE.Vector3(0, 5, 80));
        this.spacecraft.resetVelocity();
        this.spacecraft.group.scale.setScalar(0.5);
        
        // Reset effects
        this.effects.resetToNormal();
        
        // Update UI
        this.ui.setLocation('solar_system_a');
        this.ui.showMessage('🌟 Welcome to Alpha Centauri — Explore the solar system! 🌟', 5000);
        this.audio.updateForGameState('solar_system_a');
    }
    
    /**
     * Enter the wormhole
     */
    enterWormhole() {
        this.gameState = GameState.ENTERING_WORMHOLE;
        this.wormholeProgress = 0;
        this.wormholeTransitTime = 0;
        
        // Trigger entry effects
        this.effects.triggerWormholeEntry();
        this.audio.updateForGameState('entering_wormhole');
        this.ui.setLocation('entering_wormhole');
        this.ui.showMessage('ENTERING WORMHOLE — BRACE FOR TRANSIT', 3000);
        
        // Enable auto-align
        const tangent = this.wormhole.getTangentAt(0);
        this.spacecraft.setAutoAlign(true, tangent);
        
        // Start increasing speed
        this.spacecraft.setWormholeSpeedBoost(1.5);
        
        // Hide Solar System A
        setTimeout(() => {
            this.solarSystemA.setVisible(false);
        }, 1500);
    }
    
    /**
     * Exit the wormhole
     */
    exitWormhole() {
        this.gameState = GameState.EXITING_WORMHOLE;
        this.transitionProgress = 0;
        this.wormholeTransitTime = 0;
        
        // Deactivate point cloud effect
        this.wormhole.setPointCloudActive(false);
        
        // Trigger exit effects
        this.effects.triggerWormholeExit();
        this.audio.updateForGameState('exiting_wormhole');
        this.ui.setLocation('exiting_wormhole');
        this.ui.showMessage('EXITING WORMHOLE — Welcome to Gargantua System', 4000);
        
        // Show Exotic System B (black holes, pulsars, etc.)
        this.solarSystemB.setVisible(true);
    }
    
    /**
     * Complete wormhole exit transition
     */
    completeWormholeExit() {
        this.gameState = GameState.SOLAR_SYSTEM_B;
        
        // Disable auto-align
        this.spacecraft.setAutoAlign(false);
        
        // Reset speed to normal
        this.spacecraft.setWormholeSpeedBoost(this.normalSpeed);
        
        // Position spacecraft in Exotic System
        const exitPos = this.wormhole.getExitPosition();
        this.spacecraft.setPosition(new THREE.Vector3(
            exitPos.x + 50,
            exitPos.y + 20,
            exitPos.z + 80
        ));
        
        // Reset effects
        this.effects.resetToNormal();
        this.audio.updateForGameState('solar_system_b');
        this.ui.setLocation('solar_system_b');
        
        // Show exploration message
        setTimeout(() => {
            this.ui.showMessage('Explore the exotic system — Black Holes, Pulsars, Magnetars await', 5000);
        }, 2000);
    }
    
    /**
     * Handle state change events
     */
    onStateChange(from, to) {
        console.log(`State change: ${from} -> ${to}`);
        this.previousState = from;
        
        // Adjust fog based on location
        switch (to) {
            case GameState.SOLAR_SYSTEM_A:
            case GameState.SOLAR_SYSTEM_B:
                this.scene.fog.density = 0.002;
                break;
            case GameState.WORMHOLE:
                this.scene.fog.density = 0.008;
                break;
        }
    }
    
    /**
     * Update all game objects
     */
    updateGameObjects() {
        // Don't update spacecraft during launch (it's controlled by EarthLaunch)
        if (this.gameState !== GameState.LAUNCH) {
            this.spacecraft.update(this.deltaTime);
        }
        
        // Update visible solar system
        if (this.gameState === GameState.SOLAR_SYSTEM_A || 
            this.gameState === GameState.ENTERING_WORMHOLE) {
            this.solarSystemA.update(this.deltaTime);
        }
        
        if (this.gameState === GameState.SOLAR_SYSTEM_B ||
            this.gameState === GameState.EXITING_WORMHOLE) {
            this.solarSystemB.update(this.deltaTime);
        }
        
        // Update wormhole (except during launch)
        if (this.gameState !== GameState.LAUNCH) {
            this.wormhole.update(this.deltaTime);
            this.wormhole.travelProgress = this.wormholeProgress;
        }
        
        // Apply velocity-based effects (except during launch)
        if (this.gameState !== GameState.LAUNCH) {
            const normalizedSpeed = this.spacecraft.getNormalizedSpeed();
            this.effects.applyVelocityEffects(normalizedSpeed);
        }
    }
    
    /**
     * Update camera position and orientation
     */
    updateCamera() {
        // During launch, camera is controlled by EarthLaunch
        if (this.gameState === GameState.LAUNCH) {
            return;
        }
        
        switch (this.cameraMode) {
            case 'follow':
                this.updateFollowCamera();
                break;
            case 'cockpit':
                this.updateCockpitCamera();
                break;
            case 'cinematic':
                this.updateCinematicCamera();
                break;
        }
    }
    
    /**
     * Third-person follow camera
     */
    updateFollowCamera() {
        const targetPos = this.spacecraft.getCameraPosition();
        const targetLook = this.spacecraft.getCameraTarget();
        
        // Smooth camera movement
        this.camera.position.lerp(targetPos, this.cameraLerpSpeed * this.deltaTime);
        
        // Apply wormhole camera wobble (from original code)
        if (this.gameState === GameState.WORMHOLE || this.gameState === GameState.ENTERING_WORMHOLE) {
            const wobble = this.wormhole.getCameraWobble();
            this.camera.position.x += wobble.x;
            this.camera.position.y += wobble.y;
        }
        
        // Smooth look-at
        this.targetCameraLookAt.lerp(targetLook, this.cameraLerpSpeed * this.deltaTime);
        this.camera.lookAt(this.targetCameraLookAt);
    }
    
    /**
     * First-person cockpit camera
     */
    updateCockpitCamera() {
        const shipPos = this.spacecraft.getPosition();
        const shipForward = this.spacecraft.getForward();
        
        // Position slightly ahead of ship center
        this.camera.position.copy(shipPos);
        this.camera.position.y += 0.3;
        
        // Look forward
        const lookTarget = shipPos.clone().add(shipForward.multiplyScalar(100));
        this.camera.lookAt(lookTarget);
        
        // Match spacecraft rotation
        this.camera.quaternion.copy(this.spacecraft.quaternion);
    }
    
    /**
     * Cinematic camera with smooth movements
     */
    updateCinematicCamera() {
        const shipPos = this.spacecraft.getPosition();
        
        // Orbit around spacecraft
        const orbitRadius = 25;
        const orbitSpeed = 0.2;
        const orbitHeight = 10;
        
        const angle = this.elapsedTime * orbitSpeed;
        
        this.targetCameraPosition.set(
            shipPos.x + Math.cos(angle) * orbitRadius,
            shipPos.y + orbitHeight + Math.sin(this.elapsedTime * 0.3) * 3,
            shipPos.z + Math.sin(angle) * orbitRadius
        );
        
        this.camera.position.lerp(this.targetCameraPosition, 2 * this.deltaTime);
        this.camera.lookAt(shipPos);
    }
    
    /**
     * Update UI elements
     */
    updateUI() {
        const shipPos = this.spacecraft.getPosition();
        const wormholeEntry = this.wormhole.getEntryPosition();
        const wormholeDistance = shipPos.distanceTo(wormholeEntry);
        
        // Calculate actual speed (scaled for display)
        const actualSpeed = this.spacecraft.getSpeed() * 1000; // km/s
        
        // Get compass angle from spacecraft forward direction
        const forward = this.spacecraft.getForward();
        const compassAngle = Math.atan2(forward.x, forward.z);
        
        // Update UI
        this.ui.update({
            velocity: actualSpeed,
            normalizedVelocity: this.spacecraft.getNormalizedSpeed(),
            wormholeDistance: wormholeDistance,
            compassAngle: compassAngle,
            location: this.gameState
        });
    }
    
    /**
     * Update audio system
     */
    updateAudio() {
        // Update audio manager
        this.audio.update(this.deltaTime);
        
        // Modulate engine sound based on velocity and speed multiplier
        this.audio.setEngineIntensity(
            this.spacecraft.getNormalizedSpeed(),
            this.spacecraft.getSpeedMultiplier()
        );
    }
    
    /**
     * Handle window resize
     */
    onWindowResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height);
        this.effects.onResize(width, height);
    }
    
    /**
     * Dispose of all resources
     */
    dispose() {
        this.solarSystemA.dispose();
        this.solarSystemB.dispose();
        this.wormhole.dispose();
        this.spacecraft.dispose();
        this.effects.dispose();
        this.audio.dispose();
        this.ui.dispose();
        
        this.renderer.dispose();
    }
}

// Initialize the experience when DOM is ready
let game = null;

function startExperience() {
    if (game) return;
    game = new InterstellarExperience();
    
    // Expose to window for debugging
    window.game = game;
}

// Start immediately
startExperience();

export { InterstellarExperience };
