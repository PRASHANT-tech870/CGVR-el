/**
 * AudioManager.js
 * Handles all audio in the Interstellar Wormhole experience
 * - Background music (Interstellar theme)
 * - Space ambience
 * - Wormhole energy sound
 * - Spacecraft engine hum
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";

export class AudioManager {
    constructor(camera) {
        // Audio listener attached to camera
        this.listener = new THREE.AudioListener();
        camera.add(this.listener);
        
        // Audio loader
        this.audioLoader = new THREE.AudioLoader();
        
        // Master mute state
        this.isMuted = true;
        this.masterVolume = 1.0; // FULL VOLUME
        
        // Track references
        this.tracks = {
            music: null,
            ambience: null,
            wormhole: null,
            engine: null
        };
        
        // Target volumes for smooth transitions
        this.targetVolumes = {
            music: 0.5,
            ambience: 0.3,
            wormhole: 0,
            engine: 0.2
        };
        
        // Current volumes
        this.currentVolumes = {
            music: 0,
            ambience: 0,
            wormhole: 0,
            engine: 0
        };
        
        // Game state for audio context
        this.gameState = 'solar_system_a'; // 'solar_system_a', 'wormhole', 'solar_system_b'
        
        this.initialized = false;
    }
    
    /**
     * Initialize all audio tracks
     * Must be called after user interaction due to browser autoplay policies
     */
    async init() {
        if (this.initialized) return;
        
        // Create audio objects
        this.tracks.music = new THREE.Audio(this.listener);
        this.tracks.ambience = new THREE.Audio(this.listener);
        this.tracks.wormhole = new THREE.Audio(this.listener);
        this.tracks.engine = new THREE.Audio(this.listener);
        
        // Load the interstellar music (existing file)
        try {
            const musicBuffer = await this.loadAudio('interstellar.mp3');
            this.tracks.music.setBuffer(musicBuffer);
            this.tracks.music.setLoop(true);
            this.tracks.music.setVolume(0);
        } catch (e) {
            console.warn('Could not load interstellar.mp3:', e);
        }
        
        // Generate procedural audio for other tracks
        this.generateProceduralAudio();
        
        this.initialized = true;
    }
    
    /**
     * Load audio file as promise
     */
    loadAudio(url) {
        return new Promise((resolve, reject) => {
            this.audioLoader.load(url, resolve, undefined, reject);
        });
    }
    
    /**
     * Generate procedural audio buffers for ambience, wormhole, and engine sounds
     * This creates synthesized audio without needing external files
     */
    generateProceduralAudio() {
        const audioContext = this.listener.context;
        const sampleRate = audioContext.sampleRate;
        
        // Space Ambience - Low frequency rumble with subtle variations
        const ambienceDuration = 10; // seconds
        const ambienceBuffer = audioContext.createBuffer(2, sampleRate * ambienceDuration, sampleRate);
        for (let channel = 0; channel < 2; channel++) {
            const data = ambienceBuffer.getChannelData(channel);
            for (let i = 0; i < data.length; i++) {
                const t = i / sampleRate;
                // Low frequency rumble
                let sample = Math.sin(t * 30) * 0.1;
                // Add subtle noise
                sample += (Math.random() - 0.5) * 0.05;
                // Add distant "radio" crackling
                if (Math.random() < 0.001) {
                    sample += (Math.random() - 0.5) * 0.3;
                }
                // Very slow modulation
                sample *= 0.5 + 0.5 * Math.sin(t * 0.1);
                data[i] = sample * 0.3;
            }
        }
        this.tracks.ambience.setBuffer(ambienceBuffer);
        this.tracks.ambience.setLoop(true);
        this.tracks.ambience.setVolume(0);
        
        // Wormhole Energy - Oscillating, building intensity
        const wormholeDuration = 8;
        const wormholeBuffer = audioContext.createBuffer(2, sampleRate * wormholeDuration, sampleRate);
        for (let channel = 0; channel < 2; channel++) {
            const data = wormholeBuffer.getChannelData(channel);
            for (let i = 0; i < data.length; i++) {
                const t = i / sampleRate;
                // Multiple oscillating frequencies
                let sample = Math.sin(t * 80 + Math.sin(t * 2) * 20) * 0.2;
                sample += Math.sin(t * 120 + Math.sin(t * 3) * 30) * 0.15;
                sample += Math.sin(t * 200 + Math.sin(t * 5) * 50) * 0.1;
                // Add warping effect
                sample *= 1 + 0.5 * Math.sin(t * 0.5);
                // Stereo variation
                if (channel === 1) {
                    sample *= 1 + 0.2 * Math.sin(t * 0.7);
                }
                data[i] = sample * 0.4;
            }
        }
        this.tracks.wormhole.setBuffer(wormholeBuffer);
        this.tracks.wormhole.setLoop(true);
        this.tracks.wormhole.setVolume(0);
        
        // Engine Hum - LOUD dramatic rocket engine sound
        const engineDuration = 4;
        const engineBuffer = audioContext.createBuffer(2, sampleRate * engineDuration, sampleRate);
        for (let channel = 0; channel < 2; channel++) {
            const data = engineBuffer.getChannelData(channel);
            for (let i = 0; i < data.length; i++) {
                const t = i / sampleRate;
                // Deep base engine rumble
                let sample = Math.sin(t * 40) * 0.4;
                // Multiple harmonics for richness
                sample += Math.sin(t * 80) * 0.3;
                sample += Math.sin(t * 120) * 0.2;
                sample += Math.sin(t * 160) * 0.15;
                sample += Math.sin(t * 200) * 0.1;
                // High frequency turbine whine
                sample += Math.sin(t * 400 + Math.sin(t * 5) * 50) * 0.15;
                // Heavy vibration
                sample *= 1 + 0.3 * Math.sin(t * 25);
                // Engine roar noise
                sample += (Math.random() - 0.5) * 0.25;
                // Stereo variation
                if (channel === 1) {
                    sample *= 1 + 0.1 * Math.sin(t * 7);
                }
                data[i] = sample * 0.7; // LOUD!
            }
        }
        this.tracks.engine.setBuffer(engineBuffer);
        this.tracks.engine.setLoop(true);
        this.tracks.engine.setVolume(0);
        
        // Create launch sound track
        this.tracks.launch = new THREE.Audio(this.listener);
        const launchDuration = 8;
        const launchBuffer = audioContext.createBuffer(2, sampleRate * launchDuration, sampleRate);
        for (let channel = 0; channel < 2; channel++) {
            const data = launchBuffer.getChannelData(channel);
            for (let i = 0; i < data.length; i++) {
                const t = i / sampleRate;
                const progress = t / launchDuration;
                
                // Building rumble
                let sample = Math.sin(t * 30 * (1 + progress)) * 0.5 * progress;
                // Roar increases
                sample += Math.sin(t * 60 * (1 + progress * 2)) * 0.4 * progress;
                sample += Math.sin(t * 100) * 0.3 * progress;
                // Crackling fire
                if (Math.random() < 0.1 * progress) {
                    sample += (Math.random() - 0.5) * 0.6 * progress;
                }
                // Heavy bass
                sample += Math.sin(t * 20) * 0.4 * progress;
                // Noise
                sample += (Math.random() - 0.5) * 0.3 * progress;
                
                data[i] = sample * 0.8;
            }
        }
        this.tracks.launch.setBuffer(launchBuffer);
        this.tracks.launch.setLoop(false);
        this.tracks.launch.setVolume(0);
        
        // Add target volume for launch
        this.targetVolumes.launch = 0;
        this.currentVolumes.launch = 0;
    }
    
    /**
     * Toggle mute state
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        
        if (this.isMuted) {
            this.stopAll();
        } else {
            this.startAll();
        }
        
        return !this.isMuted;
    }
    
    /**
     * Start all relevant audio tracks
     */
    startAll() {
        if (!this.initialized) return;
        
        Object.keys(this.tracks).forEach(key => {
            const track = this.tracks[key];
            if (track && track.buffer && !track.isPlaying) {
                track.play();
            }
        });
        
        // Set initial volumes based on game state
        this.updateForGameState(this.gameState);
    }
    
    /**
     * Stop all audio tracks
     */
    stopAll() {
        Object.keys(this.tracks).forEach(key => {
            const track = this.tracks[key];
            if (track && track.isPlaying) {
                track.stop();
            }
        });
    }
    
    /**
     * Update audio based on game state
     * @param {string} state - 'solar_system_a', 'entering_wormhole', 'wormhole', 'exiting_wormhole', 'solar_system_b'
     */
    updateForGameState(state) {
        this.gameState = state;
        
        if (this.isMuted) return;
        
        switch (state) {
            case 'solar_system_a':
            case 'solar_system_b':
                this.targetVolumes = {
                    music: 0.5,
                    ambience: 0.3,
                    wormhole: 0,
                    engine: 0.2
                };
                break;
                
            case 'entering_wormhole':
                this.targetVolumes = {
                    music: 0.3,
                    ambience: 0.1,
                    wormhole: 0.4,
                    engine: 0.3
                };
                break;
                
            case 'wormhole':
                this.targetVolumes = {
                    music: 0.6,
                    ambience: 0.05,
                    wormhole: 0.7,
                    engine: 0.4
                };
                break;
                
            case 'exiting_wormhole':
                this.targetVolumes = {
                    music: 0.4,
                    ambience: 0.2,
                    wormhole: 0.3,
                    engine: 0.3
                };
                break;
        }
    }
    
    /**
     * Modulate engine sound based on velocity - LOUD AND DRAMATIC
     * @param {number} velocity - Normalized velocity (0-1)
     * @param {number} speedMultiplier - Wormhole speed multiplier (1.0 = normal)
     */
    setEngineIntensity(velocity, speedMultiplier = 1.0) {
        if (this.isMuted || !this.tracks.engine) return;
        
        // Dramatic changes based on speed multiplier (wormhole boost)
        const isInWormholeBoost = speedMultiplier > 1.5;
        
        // MUCH louder base volume - directly proportional to velocity
        let intensityVolume = 0.3 + velocity * 0.7; // Min 0.3, max 1.0
        
        // In wormhole with boost, engine gets EXTREMELY loud
        if (isInWormholeBoost) {
            intensityVolume = 0.6 + velocity * 0.4 + (speedMultiplier - 1) * 0.2;
        }
        
        this.targetVolumes.engine = Math.min(intensityVolume, 1.0);
        
        // DRAMATIC playback rate changes for pitch variation
        if (this.tracks.engine.isPlaying) {
            // Low velocity = low pitch, high velocity = high pitch
            let playbackRate = 0.5 + velocity * 1.0; // Range: 0.5 to 1.5
            
            // Even higher pitch in wormhole - screaming engine!
            if (isInWormholeBoost) {
                playbackRate = 1.0 + velocity * 0.8 + (speedMultiplier - 1) * 0.4;
            }
            
            this.tracks.engine.setPlaybackRate(Math.min(playbackRate, 2.5));
        }
        
        // LOUD wormhole sound in wormhole
        if (isInWormholeBoost) {
            this.targetVolumes.wormhole = 0.6 + velocity * 0.4;
            if (this.tracks.wormhole && this.tracks.wormhole.isPlaying) {
                // Dramatic pitch rise
                this.tracks.wormhole.setPlaybackRate(0.8 + velocity * 0.6 + (speedMultiplier - 1) * 0.3);
            }
        }
    }
    
    /**
     * Start launch sequence audio
     */
    startLaunchAudio() {
        if (this.isMuted || !this.tracks.launch) return;
        
        this.targetVolumes.launch = 0.9;
        this.targetVolumes.engine = 0.7;
        
        if (this.tracks.launch.buffer && !this.tracks.launch.isPlaying) {
            this.tracks.launch.play();
        }
    }
    
    /**
     * Stop launch audio
     */
    stopLaunchAudio() {
        this.targetVolumes.launch = 0;
        if (this.tracks.launch && this.tracks.launch.isPlaying) {
            this.tracks.launch.stop();
        }
    }
    
    /**
     * Update audio volumes smoothly (call each frame)
     * @param {number} deltaTime - Time since last frame
     */
    update(deltaTime) {
        if (this.isMuted || !this.initialized) return;
        
        const fadeSpeed = 2.0; // Volume change per second
        
        Object.keys(this.tracks).forEach(key => {
            const track = this.tracks[key];
            if (!track || !track.buffer) return;
            
            const target = this.targetVolumes[key] * this.masterVolume;
            const current = this.currentVolumes[key];
            
            // Smoothly interpolate volume
            if (Math.abs(target - current) > 0.001) {
                const direction = target > current ? 1 : -1;
                const newVolume = current + direction * fadeSpeed * deltaTime;
                
                // Clamp to target
                this.currentVolumes[key] = direction > 0 
                    ? Math.min(newVolume, target)
                    : Math.max(newVolume, target);
                
                track.setVolume(this.currentVolumes[key]);
            }
        });
    }
    
    /**
     * Get mute state
     */
    getMuteState() {
        return this.isMuted;
    }
    
    /**
     * Dispose of all audio resources
     */
    dispose() {
        this.stopAll();
        Object.keys(this.tracks).forEach(key => {
            if (this.tracks[key]) {
                this.tracks[key].disconnect();
            }
        });
    }
}
