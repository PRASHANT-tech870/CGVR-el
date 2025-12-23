/**
 * Effects.js
 * Post-processing effects for cinematic visuals:
 * - Bloom/glare from stars
 * - Motion blur
 * - Lens distortion
 * - Camera shake
 * - Fog and depth effects
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";
import { EffectComposer } from "https://cdn.skypack.dev/three@0.133.1/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "https://cdn.skypack.dev/three@0.133.1/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "https://cdn.skypack.dev/three@0.133.1/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "https://cdn.skypack.dev/three@0.133.1/examples/jsm/postprocessing/ShaderPass.js";

/**
 * Custom chromatic aberration shader
 */
const ChromaticAberrationShader = {
    uniforms: {
        tDiffuse: { value: null },
        amount: { value: 0.005 },
        angle: { value: 0.0 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float amount;
        uniform float angle;
        varying vec2 vUv;
        
        void main() {
            vec2 offset = amount * vec2(cos(angle), sin(angle));
            
            vec4 cr = texture2D(tDiffuse, vUv + offset);
            vec4 cg = texture2D(tDiffuse, vUv);
            vec4 cb = texture2D(tDiffuse, vUv - offset);
            
            gl_FragColor = vec4(cr.r, cg.g, cb.b, cg.a);
        }
    `
};

/**
 * Radial blur shader for motion blur effect
 */
const RadialBlurShader = {
    uniforms: {
        tDiffuse: { value: null },
        center: { value: new THREE.Vector2(0.5, 0.5) },
        strength: { value: 0.0 },
        samples: { value: 16 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 center;
        uniform float strength;
        uniform int samples;
        varying vec2 vUv;
        
        void main() {
            vec2 dir = center - vUv;
            float dist = length(dir);
            dir = normalize(dir);
            
            vec4 color = texture2D(tDiffuse, vUv);
            vec4 sum = color;
            
            for (int i = 1; i < 16; i++) {
                if (i >= samples) break;
                float t = float(i) / float(samples);
                vec2 offset = dir * t * strength * dist;
                sum += texture2D(tDiffuse, vUv + offset);
            }
            
            gl_FragColor = sum / float(samples);
        }
    `
};

/**
 * Vignette shader
 */
const VignetteShader = {
    uniforms: {
        tDiffuse: { value: null },
        darkness: { value: 0.5 },
        offset: { value: 1.0 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float darkness;
        uniform float offset;
        varying vec2 vUv;
        
        void main() {
            vec4 texel = texture2D(tDiffuse, vUv);
            
            vec2 uv = (vUv - vec2(0.5)) * vec2(offset);
            float vignette = 1.0 - dot(uv, uv);
            vignette = clamp(pow(vignette, darkness), 0.0, 1.0);
            
            gl_FragColor = vec4(texel.rgb * vignette, texel.a);
        }
    `
};

/**
 * Lens distortion shader (barrel/pincushion)
 */
const LensDistortionShader = {
    uniforms: {
        tDiffuse: { value: null },
        distortion: { value: 0.0 },
        dispersion: { value: 0.0 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float distortion;
        uniform float dispersion;
        varying vec2 vUv;
        
        vec2 barrelDistortion(vec2 coord, float amt) {
            vec2 cc = coord - 0.5;
            float dist = dot(cc, cc);
            return coord + cc * dist * amt;
        }
        
        void main() {
            vec2 uv = vUv;
            
            float rDist = distortion * (1.0 + dispersion);
            float gDist = distortion;
            float bDist = distortion * (1.0 - dispersion);
            
            float r = texture2D(tDiffuse, barrelDistortion(uv, rDist)).r;
            float g = texture2D(tDiffuse, barrelDistortion(uv, gDist)).g;
            float b = texture2D(tDiffuse, barrelDistortion(uv, bDist)).b;
            
            gl_FragColor = vec4(r, g, b, 1.0);
        }
    `
};

/**
 * Film grain shader
 */
const FilmGrainShader = {
    uniforms: {
        tDiffuse: { value: null },
        time: { value: 0 },
        amount: { value: 0.05 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float time;
        uniform float amount;
        varying vec2 vUv;
        
        float random(vec2 p) {
            return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }
        
        void main() {
            vec4 color = texture2D(tDiffuse, vUv);
            float grain = random(vUv + time) * amount;
            color.rgb += grain - amount * 0.5;
            gl_FragColor = color;
        }
    `
};

/**
 * Effects Manager class
 */
export class EffectsManager {
    constructor(renderer, scene, camera) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        
        // Effect composer
        this.composer = null;
        
        // Individual passes
        this.renderPass = null;
        this.bloomPass = null;
        this.chromaticPass = null;
        this.radialBlurPass = null;
        this.vignettePass = null;
        this.lensDistortionPass = null;
        this.filmGrainPass = null;
        
        // Camera shake
        this.shakeIntensity = 0;
        this.shakeDecay = 0.95;
        this.originalCameraPosition = new THREE.Vector3();
        
        // Effect states
        this.wormholeIntensity = 0;
        this.motionBlurIntensity = 0;
        this.time = 0;
        
        // Initialize
        this.init();
    }
    
    /**
     * Initialize the effect composer and all passes
     */
    init() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        // Create composer
        this.composer = new EffectComposer(this.renderer);
        
        // Render pass - renders the scene
        this.renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(this.renderPass);
        
        // Bloom pass - creates glow effect
        this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(width, height),
            0.8,   // strength
            0.4,   // radius
            0.85   // threshold
        );
        this.composer.addPass(this.bloomPass);
        
        // Chromatic aberration pass
        this.chromaticPass = new ShaderPass(ChromaticAberrationShader);
        this.chromaticPass.uniforms.amount.value = 0;
        this.composer.addPass(this.chromaticPass);
        
        // Radial blur pass
        this.radialBlurPass = new ShaderPass(RadialBlurShader);
        this.radialBlurPass.uniforms.strength.value = 0;
        this.composer.addPass(this.radialBlurPass);
        
        // Lens distortion pass
        this.lensDistortionPass = new ShaderPass(LensDistortionShader);
        this.lensDistortionPass.uniforms.distortion.value = 0;
        this.composer.addPass(this.lensDistortionPass);
        
        // Vignette pass
        this.vignettePass = new ShaderPass(VignetteShader);
        this.vignettePass.uniforms.darkness.value = 0.5;
        this.vignettePass.uniforms.offset.value = 1.2;
        this.composer.addPass(this.vignettePass);
        
        // Film grain pass (last)
        this.filmGrainPass = new ShaderPass(FilmGrainShader);
        this.filmGrainPass.uniforms.amount.value = 0.03;
        this.composer.addPass(this.filmGrainPass);
    }
    
    /**
     * Update effects each frame
     * @param {number} deltaTime
     */
    update(deltaTime) {
        this.time += deltaTime;
        
        // Update film grain time
        if (this.filmGrainPass) {
            this.filmGrainPass.uniforms.time.value = this.time;
        }
        
        // Update camera shake
        this.updateCameraShake(deltaTime);
        
        // Smoothly decay wormhole effects
        this.wormholeIntensity *= 0.95;
        this.motionBlurIntensity *= 0.95;
        
        // Apply wormhole effects
        this.applyChromaticAberration(this.wormholeIntensity * 0.02);
        this.applyRadialBlur(this.motionBlurIntensity * 0.3);
        this.applyLensDistortion(this.wormholeIntensity * 0.15, this.wormholeIntensity * 0.1);
    }
    
    /**
     * Render the scene with effects
     */
    render() {
        this.composer.render();
    }
    
    /**
     * Apply camera shake
     * @param {number} intensity - Shake intensity (0-1)
     */
    addCameraShake(intensity) {
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }
    
    /**
     * Update camera shake
     */
    updateCameraShake(deltaTime) {
        if (this.shakeIntensity > 0.001) {
            const shakeX = (Math.random() - 0.5) * this.shakeIntensity * 0.5;
            const shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.5;
            const shakeZ = (Math.random() - 0.5) * this.shakeIntensity * 0.2;
            
            this.camera.position.x += shakeX;
            this.camera.position.y += shakeY;
            this.camera.position.z += shakeZ;
            
            this.shakeIntensity *= this.shakeDecay;
        }
    }
    
    /**
     * Set chromatic aberration amount
     */
    applyChromaticAberration(amount) {
        if (this.chromaticPass) {
            this.chromaticPass.uniforms.amount.value = amount;
            this.chromaticPass.uniforms.angle.value = this.time * 0.5;
        }
    }
    
    /**
     * Set radial blur strength
     */
    applyRadialBlur(strength) {
        if (this.radialBlurPass) {
            this.radialBlurPass.uniforms.strength.value = strength;
        }
    }
    
    /**
     * Set lens distortion
     */
    applyLensDistortion(distortion, dispersion = 0) {
        if (this.lensDistortionPass) {
            this.lensDistortionPass.uniforms.distortion.value = distortion;
            this.lensDistortionPass.uniforms.dispersion.value = dispersion;
        }
    }
    
    /**
     * Set vignette parameters
     */
    setVignette(darkness, offset) {
        if (this.vignettePass) {
            this.vignettePass.uniforms.darkness.value = darkness;
            this.vignettePass.uniforms.offset.value = offset;
        }
    }
    
    /**
     * Set bloom parameters
     */
    setBloom(strength, radius, threshold) {
        if (this.bloomPass) {
            this.bloomPass.strength = strength;
            this.bloomPass.radius = radius;
            this.bloomPass.threshold = threshold;
        }
    }
    
    /**
     * Set film grain amount
     */
    setFilmGrain(amount) {
        if (this.filmGrainPass) {
            this.filmGrainPass.uniforms.amount.value = amount;
        }
    }
    
    /**
     * Trigger wormhole entry effects
     */
    triggerWormholeEntry() {
        this.wormholeIntensity = 1;
        this.motionBlurIntensity = 1;
        this.addCameraShake(0.3);
        
        // Increase bloom
        this.setBloom(1.5, 0.6, 0.7);
        this.setVignette(0.7, 1.5);
    }
    
    /**
     * Trigger wormhole interior effects
     */
    setWormholeInterior(intensity) {
        this.wormholeIntensity = intensity;
        this.motionBlurIntensity = intensity * 0.8;
        
        // Continuous slight shake
        if (intensity > 0.5) {
            this.addCameraShake(intensity * 0.05);
        }
        
        // Adjust bloom for interior
        this.setBloom(1.2 + intensity * 0.5, 0.5, 0.75);
        this.setVignette(0.6 + intensity * 0.3, 1.3);
    }
    
    /**
     * Trigger wormhole exit effects
     */
    triggerWormholeExit() {
        this.wormholeIntensity = 1.5;
        this.motionBlurIntensity = 0.8;
        this.addCameraShake(0.4);
    }
    
    /**
     * Reset to normal space effects
     */
    resetToNormal() {
        this.wormholeIntensity = 0;
        this.motionBlurIntensity = 0;
        this.setBloom(0.8, 0.4, 0.85);
        this.setVignette(0.5, 1.2);
    }
    
    /**
     * Apply velocity-based motion blur
     * @param {number} velocity - Normalized velocity (0-1)
     */
    applyVelocityEffects(velocity) {
        // Motion blur increases with velocity
        this.motionBlurIntensity = Math.max(this.motionBlurIntensity, velocity * 0.5);
        
        // Slight camera shake at high speeds
        if (velocity > 0.7) {
            this.addCameraShake((velocity - 0.7) * 0.1);
        }
    }
    
    /**
     * Handle window resize
     */
    onResize(width, height) {
        this.composer.setSize(width, height);
        
        if (this.bloomPass) {
            this.bloomPass.resolution.set(width, height);
        }
    }
    
    /**
     * Dispose of resources
     */
    dispose() {
        this.composer.dispose();
    }
}
