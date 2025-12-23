/**
 * Wormhole.js
 * Creates an Interstellar-style wormhole with:
 * - Catmull-Rom spline path for curved tunnel
 * - Custom shader with distortion, chromatic aberration, swirling noise
 * - Animated interior textures simulating warped spacetime
 * - Entry/exit portals with gravitational lensing effect
 * - Classic cylindrical point-cloud effect for intense transit
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";
import { ImprovedNoise } from "https://cdn.skypack.dev/three@0.133.1/examples/jsm/math/ImprovedNoise.js";

/**
 * Wormhole interior shader - creates the warped spacetime effect
 */
const WormholeShader = {
    uniforms: {
        time: { value: 0 },
        travelProgress: { value: 0 },
        noiseScale: { value: 2.0 },
        distortionStrength: { value: 0.3 },
        colorShift: { value: 0.0 },
        innerColor: { value: new THREE.Color(0x1a0a2e) },
        outerColor: { value: new THREE.Color(0x4a2c7a) },
        streakColor: { value: new THREE.Color(0x88ccff) },
        energyColor: { value: new THREE.Color(0xff8844) },
        opacity: { value: 1.0 }
    },
    
    vertexShader: `
        varying vec2 vUv;
        varying vec3 vPosition;
        varying vec3 vNormal;
        varying float vDistFromCenter;
        
        uniform float time;
        uniform float distortionStrength;
        
        // Simplex noise functions
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        
        float snoise(vec3 v) {
            const vec2 C = vec2(1.0/6.0, 1.0/3.0);
            const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
            
            vec3 i  = floor(v + dot(v, C.yyy));
            vec3 x0 = v - i + dot(i, C.xxx);
            
            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min(g.xyz, l.zxy);
            vec3 i2 = max(g.xyz, l.zxy);
            
            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.yyy;
            vec3 x3 = x0 - D.yyy;
            
            i = mod289(i);
            vec4 p = permute(permute(permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0))
                + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                + i.x + vec4(0.0, i1.x, i2.x, 1.0));
            
            float n_ = 0.142857142857;
            vec3 ns = n_ * D.wyz - D.xzx;
            
            vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
            
            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_);
            
            vec4 x = x_ *ns.x + ns.yyyy;
            vec4 y = y_ *ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);
            
            vec4 b0 = vec4(x.xy, y.xy);
            vec4 b1 = vec4(x.zw, y.zw);
            
            vec4 s0 = floor(b0)*2.0 + 1.0;
            vec4 s1 = floor(b1)*2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));
            
            vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
            vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
            
            vec3 p0 = vec3(a0.xy, h.x);
            vec3 p1 = vec3(a0.zw, h.y);
            vec3 p2 = vec3(a1.xy, h.z);
            vec3 p3 = vec3(a1.zw, h.w);
            
            vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
            p0 *= norm.x;
            p1 *= norm.y;
            p2 *= norm.z;
            p3 *= norm.w;
            
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }
        
        void main() {
            vUv = uv;
            vNormal = normal;
            
            // Calculate distance from tube center
            vDistFromCenter = length(position.xy);
            
            // Apply noise-based distortion to vertices
            vec3 pos = position;
            float noiseVal = snoise(vec3(pos.x * 0.5, pos.y * 0.5, pos.z * 0.1 + time * 0.5));
            pos.xy += normal.xy * noiseVal * distortionStrength;
            
            vPosition = pos;
            
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
    `,
    
    fragmentShader: `
        varying vec2 vUv;
        varying vec3 vPosition;
        varying vec3 vNormal;
        varying float vDistFromCenter;
        
        uniform float time;
        uniform float travelProgress;
        uniform float noiseScale;
        uniform float colorShift;
        uniform vec3 innerColor;
        uniform vec3 outerColor;
        uniform vec3 streakColor;
        uniform vec3 energyColor;
        uniform float opacity;
        
        // Simplex noise
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        
        float snoise(vec3 v) {
            const vec2 C = vec2(1.0/6.0, 1.0/3.0);
            const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
            
            vec3 i  = floor(v + dot(v, C.yyy));
            vec3 x0 = v - i + dot(i, C.xxx);
            
            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min(g.xyz, l.zxy);
            vec3 i2 = max(g.xyz, l.zxy);
            
            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.yyy;
            vec3 x3 = x0 - D.yyy;
            
            i = mod289(i);
            vec4 p = permute(permute(permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0))
                + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                + i.x + vec4(0.0, i1.x, i2.x, 1.0));
            
            float n_ = 0.142857142857;
            vec3 ns = n_ * D.wyz - D.xzx;
            
            vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
            
            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_);
            
            vec4 x = x_ *ns.x + ns.yyyy;
            vec4 y = y_ *ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);
            
            vec4 b0 = vec4(x.xy, y.xy);
            vec4 b1 = vec4(x.zw, y.zw);
            
            vec4 s0 = floor(b0)*2.0 + 1.0;
            vec4 s1 = floor(b1)*2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));
            
            vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
            vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
            
            vec3 p0 = vec3(a0.xy, h.x);
            vec3 p1 = vec3(a0.zw, h.y);
            vec3 p2 = vec3(a1.xy, h.z);
            vec3 p3 = vec3(a1.zw, h.w);
            
            vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
            p0 *= norm.x;
            p1 *= norm.y;
            p2 *= norm.z;
            p3 *= norm.w;
            
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }
        
        // FBM (Fractal Brownian Motion) for more complex noise
        float fbm(vec3 p) {
            float value = 0.0;
            float amplitude = 0.5;
            float frequency = 1.0;
            for (int i = 0; i < 5; i++) {
                value += amplitude * snoise(p * frequency);
                amplitude *= 0.5;
                frequency *= 2.0;
            }
            return value;
        }
        
        void main() {
            // Animated UV coordinates
            vec2 uv = vUv;
            float scrollSpeed = 2.0;
            uv.y -= time * scrollSpeed; // Scroll effect for travel illusion
            
            // Swirling distortion
            float swirl = sin(uv.y * 10.0 + time * 2.0) * 0.1;
            uv.x += swirl;
            
            // Multi-layered noise for depth
            vec3 noiseCoord = vec3(uv * noiseScale, time * 0.3);
            float noise1 = fbm(noiseCoord);
            float noise2 = fbm(noiseCoord * 2.0 + vec3(100.0));
            float noise3 = snoise(noiseCoord * 4.0 + vec3(50.0, 0.0, time));
            
            // Base gradient from center
            float radialGrad = smoothstep(0.0, 1.0, vDistFromCenter / 5.0);
            
            // Mix colors based on noise and position
            vec3 color = mix(innerColor, outerColor, radialGrad);
            
            // Add energy streaks
            float streak = pow(abs(noise1), 3.0);
            color = mix(color, streakColor, streak * 0.5);
            
            // Add bright energy pulses
            float pulse = sin(uv.y * 20.0 - time * 5.0) * 0.5 + 0.5;
            pulse *= pow(noise2 * 0.5 + 0.5, 2.0);
            color = mix(color, energyColor, pulse * 0.3);
            
            // Chromatic aberration effect at edges
            float edgeDist = 1.0 - radialGrad;
            vec3 aberration = vec3(
                noise1 * 0.1,
                noise2 * 0.1,
                noise3 * 0.1
            );
            color += aberration * edgeDist * colorShift;
            
            // Add star-like sparkles
            float sparkle = pow(max(0.0, noise3), 8.0);
            color += vec3(1.0) * sparkle * 0.5;
            
            // Depth fade based on travel progress
            float depthFade = 1.0 - abs(travelProgress - 0.5) * 0.5;
            
            // Final alpha
            float alpha = opacity * (0.6 + noise1 * 0.4) * depthFade;
            
            // Glow at tube edges
            float edgeGlow = pow(radialGrad, 2.0) * 0.5;
            color += energyColor * edgeGlow;
            
            gl_FragColor = vec4(color, alpha);
        }
    `
};

/**
 * Portal shader - creates the wormhole mouth effect with gravitational lensing
 */
const PortalShader = {
    uniforms: {
        time: { value: 0 },
        portalColor: { value: new THREE.Color(0x4488ff) },
        ringColor: { value: new THREE.Color(0xff8844) },
        intensity: { value: 1.0 },
        distortion: { value: 0.5 }
    },
    
    vertexShader: `
        varying vec2 vUv;
        varying vec3 vPosition;
        
        void main() {
            vUv = uv;
            vPosition = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    
    fragmentShader: `
        varying vec2 vUv;
        varying vec3 vPosition;
        
        uniform float time;
        uniform vec3 portalColor;
        uniform vec3 ringColor;
        uniform float intensity;
        uniform float distortion;
        
        void main() {
            // Calculate distance from center
            vec2 center = vec2(0.5, 0.5);
            vec2 uv = vUv - center;
            float dist = length(uv);
            
            // Rotating rings
            float angle = atan(uv.y, uv.x);
            float ringPattern = sin(angle * 8.0 + time * 2.0) * 0.5 + 0.5;
            ringPattern *= sin(dist * 30.0 - time * 3.0) * 0.5 + 0.5;
            
            // Central glow
            float glow = 1.0 - smoothstep(0.0, 0.5, dist);
            glow = pow(glow, 2.0);
            
            // Edge ring
            float ring = smoothstep(0.35, 0.4, dist) * (1.0 - smoothstep(0.45, 0.5, dist));
            ring *= 1.0 + sin(angle * 12.0 - time * 4.0) * 0.3;
            
            // Combine colors
            vec3 color = portalColor * glow * intensity;
            color += ringColor * ring * 2.0;
            color += portalColor * ringPattern * 0.3;
            
            // Gravitational lensing distortion effect
            float lensing = pow(1.0 - dist, 3.0);
            color += vec3(0.5, 0.7, 1.0) * lensing * 0.5;
            
            // Alpha based on distance
            float alpha = glow + ring * 0.8 + ringPattern * 0.2;
            alpha = clamp(alpha, 0.0, 1.0);
            
            // Fade out at edges
            alpha *= 1.0 - smoothstep(0.4, 0.5, dist);
            
            gl_FragColor = vec4(color, alpha * intensity);
        }
    `
};

/**
 * Main Wormhole class
 */
export class Wormhole {
    constructor(config = {}) {
        this.group = new THREE.Group();
        
        // Wormhole configuration
        this.entryPosition = config.entryPosition || new THREE.Vector3(100, 0, 0);
        this.exitPosition = config.exitPosition || new THREE.Vector3(0, 0, -900);
        this.radius = config.radius || 8;
        this.length = config.length || 150;
        this.segments = config.segments || 200;
        this.radialSegments = config.radialSegments || 64;
        
        // State
        this.isActive = true;
        this.travelProgress = 0;
        this.time = 0;
        
        // Components
        this.tunnel = null;
        this.entryPortal = null;
        this.exitPortal = null;
        this.spline = null;
        this.splinePoints = [];
        
        // Point cloud effect (classic cylindrical wormhole)
        this.pointCloudTubes = [];
        this.pointCloudActive = false;
        this.pointCloudSpeed = 0.5;
        
        // Create the wormhole
        this.createSpline();
        this.createTunnel();
        this.createPortals();
        this.createParticles();
        this.createPointCloudEffect();
        
        // Position the group
        this.group.position.copy(this.entryPosition);
    }
    
    /**
     * Create the classic cylindrical point-cloud wormhole effect
     * Based on original index.js implementation - EXTRA CRAZY VERSION
     */
    createPointCloudEffect() {
        const radius = 3; // Same as original
        const tubeLength = 200; // Same as original
        const noise = new ImprovedNoise();
        
        const tubeGeo = new THREE.CylinderGeometry(radius, radius, tubeLength, 128, 4096, true);
        const tubeVerts = tubeGeo.attributes.position;
        const colors = [];
        
        let p = new THREE.Vector3();
        let v3 = new THREE.Vector3();
        const noisefreq = 0.1;
        const noiseAmp = 0.5;
        const color = new THREE.Color();
        const hueNoiseFreq = 0.005;
        
        for (let i = 0; i < tubeVerts.count; i += 1) {
            p.fromBufferAttribute(tubeVerts, i);
            v3.copy(p);
            let vertexNoise = noise.noise(
                v3.x * noisefreq,
                v3.y * noisefreq,
                v3.z
            );
            v3.addScaledVector(p, vertexNoise * noiseAmp);
            tubeVerts.setXYZ(i, v3.x, p.y, v3.z);
            
            let colorNoise = noise.noise(v3.x * hueNoiseFreq, v3.y * hueNoiseFreq, i * 0.001 * hueNoiseFreq);
            color.setHSL(0.5 - colorNoise, 1, 0.5);
            colors.push(color.r, color.g, color.b);
        }
        
        const mat = new THREE.PointsMaterial({ 
            size: 0.03, // Original size
            vertexColors: true,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending
        });
        
        // Create two tubes for seamless looping - EXACTLY like original
        for (let index = 0; index < 2; index++) {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", tubeVerts.clone());
            geo.setAttribute("color", new THREE.Float32BufferAttribute([...colors], 3));
            const points = new THREE.Points(geo, mat.clone());
            points.rotation.x = Math.PI * 0.5;
            points.position.z = -tubeLength * index;
            points.visible = false;
            
            this.pointCloudTubes.push({
                points: points,
                startPosZ: -tubeLength * index,
                endPosZ: tubeLength,
                resetPosZ: -tubeLength,
                rotationSpeed: 0.005 // Original rotation speed
            });
            
            this.group.add(points);
        }
        
        // Camera wobble parameters (from original: camera.position.x/y = cos/sin(t * 0.001) * 1.5)
        this.cameraWobbleIntensity = 1.5;
        this.cameraWobbleTime = 0;
    }
    
    /**
     * Activate/deactivate point cloud effect
     */
    setPointCloudActive(active, speed = 0.2) {
        this.pointCloudActive = active;
        this.pointCloudSpeed = speed; // Original speed was 0.2
        this.cameraWobbleTime = 0;
        
        this.pointCloudTubes.forEach(tube => {
            tube.points.visible = active;
        });
        
        // Hide/show main tunnel based on point cloud state
        if (this.tunnel) this.tunnel.visible = !active;
        if (this.innerTunnel) this.innerTunnel.visible = !active;
    }
    
    /**
     * Update point cloud effect - EXACTLY like original animate function
     */
    updatePointCloud(deltaTime) {
        if (!this.pointCloudActive) return;
        
        // Update time for camera wobble
        this.cameraWobbleTime += deltaTime * 1000; // Convert to ms like original
        
        this.pointCloudTubes.forEach(tube => {
            // Rotation - EXACTLY like original: points.rotation.y += 0.005
            tube.points.rotation.y += tube.rotationSpeed;
            
            // Movement - EXACTLY like original: points.position.z += speed (0.2)
            tube.points.position.z += this.pointCloudSpeed;
            
            // Reset - EXACTLY like original
            if (tube.points.position.z > tube.endPosZ) {
                tube.points.position.z = tube.resetPosZ;
            }
        });
    }
    
    /**
     * Get camera wobble offset - replicates original camera wobble
     * Original: camera.position.x = Math.cos(t * 0.001) * 1.5
     * Original: camera.position.y = Math.sin(t * 0.001) * 1.5
     */
    getCameraWobble() {
        if (!this.pointCloudActive) {
            return { x: 0, y: 0 };
        }
        
        return {
            x: Math.cos(this.cameraWobbleTime * 0.001) * this.cameraWobbleIntensity,
            y: Math.sin(this.cameraWobbleTime * 0.001) * this.cameraWobbleIntensity
        };
    }
    
    /**
     * Set intensity of point cloud effect (for ramping up during transit)
     */
    setPointCloudIntensity(intensity) {
        // Increase speed and rotation based on intensity
        this.pointCloudSpeed = 0.2 + intensity * 0.3; // 0.2 to 0.5
        this.cameraWobbleIntensity = 1.5 + intensity * 1.0; // 1.5 to 2.5
        
        this.pointCloudTubes.forEach(tube => {
            tube.rotationSpeed = 0.005 + intensity * 0.01; // 0.005 to 0.015
            
            // Increase opacity/brightness with intensity
            if (tube.points.material) {
                tube.points.material.size = 0.03 + intensity * 0.02;
            }
        });
    }
    
    /**
     * Create the Catmull-Rom spline path for the wormhole
     */
    createSpline() {
        // Create a curved path with multiple control points
        const numPoints = 10;
        this.splinePoints = [];
        
        for (let i = 0; i < numPoints; i++) {
            const t = i / (numPoints - 1);
            
            // Base position along tunnel
            const z = -t * this.length;
            
            // Add curvature - S-curve through space
            const curveX = Math.sin(t * Math.PI * 2) * 15;
            const curveY = Math.cos(t * Math.PI) * 10;
            
            // Add some twist
            const twist = Math.sin(t * Math.PI * 3) * 5;
            
            this.splinePoints.push(new THREE.Vector3(
                curveX + twist,
                curveY,
                z
            ));
        }
        
        // Create Catmull-Rom spline
        this.spline = new THREE.CatmullRomCurve3(this.splinePoints, false, 'catmullrom', 0.5);
    }
    
    /**
     * Create the tunnel geometry with custom shader
     */
    createTunnel() {
        // Generate tube geometry along the spline
        const geometry = new THREE.TubeGeometry(
            this.spline,
            this.segments,
            this.radius,
            this.radialSegments,
            false
        );
        
        // Create shader material
        this.tunnelMaterial = new THREE.ShaderMaterial({
            uniforms: THREE.UniformsUtils.clone(WormholeShader.uniforms),
            vertexShader: WormholeShader.vertexShader,
            fragmentShader: WormholeShader.fragmentShader,
            transparent: true,
            side: THREE.BackSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        this.tunnel = new THREE.Mesh(geometry, this.tunnelMaterial);
        this.group.add(this.tunnel);
        
        // Create inner glow layer
        const innerGeometry = new THREE.TubeGeometry(
            this.spline,
            this.segments,
            this.radius * 0.9,
            this.radialSegments,
            false
        );
        
        const innerMaterial = new THREE.ShaderMaterial({
            uniforms: {
                ...THREE.UniformsUtils.clone(WormholeShader.uniforms),
                innerColor: { value: new THREE.Color(0x2a1a4e) },
                outerColor: { value: new THREE.Color(0x6a4c9a) },
                opacity: { value: 0.5 }
            },
            vertexShader: WormholeShader.vertexShader,
            fragmentShader: WormholeShader.fragmentShader,
            transparent: true,
            side: THREE.BackSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        this.innerTunnel = new THREE.Mesh(innerGeometry, innerMaterial);
        this.group.add(this.innerTunnel);
    }
    
    /**
     * Create entry and exit portal effects
     */
    createPortals() {
        // Portal geometry - disc with hole
        const portalGeometry = new THREE.RingGeometry(0, this.radius * 1.5, 64, 8);
        
        // Entry portal
        this.entryPortalMaterial = new THREE.ShaderMaterial({
            uniforms: THREE.UniformsUtils.clone(PortalShader.uniforms),
            vertexShader: PortalShader.vertexShader,
            fragmentShader: PortalShader.fragmentShader,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        this.entryPortal = new THREE.Mesh(portalGeometry, this.entryPortalMaterial);
        this.entryPortal.position.copy(this.splinePoints[0]);
        
        // Orient portal to face along spline tangent
        const tangent = this.spline.getTangentAt(0);
        this.entryPortal.lookAt(this.entryPortal.position.clone().add(tangent));
        
        this.group.add(this.entryPortal);
        
        // Exit portal
        this.exitPortalMaterial = new THREE.ShaderMaterial({
            uniforms: {
                ...THREE.UniformsUtils.clone(PortalShader.uniforms),
                portalColor: { value: new THREE.Color(0xff6644) },
                ringColor: { value: new THREE.Color(0xffaa44) }
            },
            vertexShader: PortalShader.vertexShader,
            fragmentShader: PortalShader.fragmentShader,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        
        this.exitPortal = new THREE.Mesh(portalGeometry.clone(), this.exitPortalMaterial);
        this.exitPortal.position.copy(this.splinePoints[this.splinePoints.length - 1]);
        
        const exitTangent = this.spline.getTangentAt(1);
        this.exitPortal.lookAt(this.exitPortal.position.clone().sub(exitTangent));
        
        this.group.add(this.exitPortal);
        
        // Add point lights at portals
        const entryLight = new THREE.PointLight(0x4488ff, 2, 50);
        entryLight.position.copy(this.splinePoints[0]);
        this.group.add(entryLight);
        
        const exitLight = new THREE.PointLight(0xff6644, 2, 50);
        exitLight.position.copy(this.splinePoints[this.splinePoints.length - 1]);
        this.group.add(exitLight);
    }
    
    /**
     * Create particle system inside the wormhole for depth
     */
    createParticles() {
        const particleCount = 2000;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const sizes = [];
        
        for (let i = 0; i < particleCount; i++) {
            // Position along spline
            const t = Math.random();
            const point = this.spline.getPointAt(t);
            
            // Random offset from center
            const angle = Math.random() * Math.PI * 2;
            const radiusOffset = Math.random() * this.radius * 0.8;
            
            // Get perpendicular vectors
            const tangent = this.spline.getTangentAt(t);
            const normal = new THREE.Vector3(0, 1, 0);
            const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
            normal.crossVectors(binormal, tangent).normalize();
            
            const offset = new THREE.Vector3()
                .addScaledVector(normal, Math.cos(angle) * radiusOffset)
                .addScaledVector(binormal, Math.sin(angle) * radiusOffset);
            
            point.add(offset);
            
            positions.push(point.x, point.y, point.z);
            
            // Random colors (blue to purple to orange)
            const colorChoice = Math.random();
            if (colorChoice < 0.5) {
                colors.push(0.3, 0.5, 1.0);
            } else if (colorChoice < 0.8) {
                colors.push(0.6, 0.3, 0.9);
            } else {
                colors.push(1.0, 0.5, 0.2);
            }
            
            sizes.push(0.1 + Math.random() * 0.3);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        
        const material = new THREE.PointsMaterial({
            size: 0.2,
            vertexColors: true,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        
        this.particles = new THREE.Points(geometry, material);
        this.group.add(this.particles);
    }
    
    /**
     * Get position along the wormhole spline
     * @param {number} t - Progress (0 to 1)
     * @returns {THREE.Vector3} World position
     */
    getPositionAt(t) {
        const localPos = this.spline.getPointAt(Math.max(0, Math.min(1, t)));
        return localPos.clone().add(this.group.position);
    }
    
    /**
     * Get tangent (direction) along the wormhole spline
     * @param {number} t - Progress (0 to 1)
     * @returns {THREE.Vector3} Tangent direction
     */
    getTangentAt(t) {
        return this.spline.getTangentAt(Math.max(0, Math.min(1, t)));
    }
    
    /**
     * Get the entry position in world coordinates
     */
    getEntryPosition() {
        return this.entryPosition.clone();
    }
    
    /**
     * Get the exit position in world coordinates
     */
    getExitPosition() {
        return this.exitPosition.clone();
    }
    
    /**
     * Get the entry radius for collision detection
     */
    getEntryRadius() {
        return this.radius * 2;
    }
    
    /**
     * Check if a position is near the wormhole entry
     * @param {THREE.Vector3} position
     * @returns {boolean}
     */
    isNearEntry(position) {
        const entryWorld = this.getEntryPosition();
        return position.distanceTo(entryWorld) < this.radius * 3;
    }
    
    /**
     * Check if a position is inside the wormhole
     * @param {THREE.Vector3} position
     * @returns {boolean}
     */
    isInside(position) {
        // Check distance to spline
        const localPos = position.clone().sub(this.group.position);
        
        // Sample points along spline to find closest
        let minDist = Infinity;
        for (let t = 0; t <= 1; t += 0.02) {
            const splinePoint = this.spline.getPointAt(t);
            const dist = localPos.distanceTo(splinePoint);
            if (dist < minDist) {
                minDist = dist;
            }
        }
        
        return minDist < this.radius * 1.5;
    }
    
    /**
     * Get travel progress (0-1) based on position
     * @param {THREE.Vector3} position
     * @returns {number}
     */
    getTravelProgress(position) {
        const localPos = position.clone().sub(this.group.position);
        
        let closestT = 0;
        let minDist = Infinity;
        
        for (let t = 0; t <= 1; t += 0.01) {
            const splinePoint = this.spline.getPointAt(t);
            const dist = localPos.distanceTo(splinePoint);
            if (dist < minDist) {
                minDist = dist;
                closestT = t;
            }
        }
        
        return closestT;
    }
    
    /**
     * Update wormhole animations
     * @param {number} deltaTime
     */
    update(deltaTime) {
        this.time += deltaTime;
        
        // Update point cloud effect
        this.updatePointCloud(deltaTime);
        
        // Update tunnel shader uniforms
        if (this.tunnelMaterial && this.tunnel.visible) {
            this.tunnelMaterial.uniforms.time.value = this.time;
            this.tunnelMaterial.uniforms.travelProgress.value = this.travelProgress;
        }
        
        if (this.innerTunnel && this.innerTunnel.material && this.innerTunnel.visible) {
            this.innerTunnel.material.uniforms.time.value = this.time;
        }
        
        // Update portal shaders
        if (this.entryPortalMaterial) {
            this.entryPortalMaterial.uniforms.time.value = this.time;
        }
        if (this.exitPortalMaterial) {
            this.exitPortalMaterial.uniforms.time.value = this.time;
        }
        
        // Animate particles
        if (this.particles) {
            const positions = this.particles.geometry.attributes.position.array;
            const speed = this.pointCloudActive ? 60 : 20; // Faster in point cloud mode
            for (let i = 0; i < positions.length; i += 3) {
                // Move particles along the tunnel
                positions[i + 2] -= deltaTime * speed;
                
                // Reset particles that exit
                if (positions[i + 2] < -this.length - 10) {
                    positions[i + 2] = 10;
                }
            }
            this.particles.geometry.attributes.position.needsUpdate = true;
            
            // Rotate particles - faster in point cloud mode
            this.particles.rotation.z += deltaTime * (this.pointCloudActive ? 0.5 : 0.1);
        }
    }
    
    /**
     * Set the color shift for chromatic aberration effect
     * @param {number} value - 0 to 1
     */
    setColorShift(value) {
        if (this.tunnelMaterial) {
            this.tunnelMaterial.uniforms.colorShift.value = value;
        }
    }
    
    /**
     * Set portal intensity (for fade effects)
     * @param {string} portal - 'entry' or 'exit'
     * @param {number} intensity - 0 to 1
     */
    setPortalIntensity(portal, intensity) {
        if (portal === 'entry' && this.entryPortalMaterial) {
            this.entryPortalMaterial.uniforms.intensity.value = intensity;
        } else if (portal === 'exit' && this.exitPortalMaterial) {
            this.exitPortalMaterial.uniforms.intensity.value = intensity;
        }
    }
    
    /**
     * Set visibility
     */
    setVisible(visible) {
        this.group.visible = visible;
    }
    
    /**
     * Dispose of all resources
     */
    dispose() {
        this.group.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
    }
}
