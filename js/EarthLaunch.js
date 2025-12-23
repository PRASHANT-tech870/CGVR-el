/**
 * EarthLaunch.js
 * Epic launch sequence from Earth (Bangalore, India)
 * - Earth with realistic atmosphere
 * - City lights visible
 * - Launch pad with smoke/fire effects
 * - Dramatic camera movement
 * - Atmospheric exit effects
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";

/**
 * Earth with atmosphere and city lights
 */
class Earth {
    constructor() {
        this.group = new THREE.Group();
        this.time = 0;
        
        this.createEarth();
        this.createAtmosphere();
        this.createClouds();
        this.createCityLights();
    }
    
    createEarth() {
        // Earth sphere
        const geometry = new THREE.SphereGeometry(50, 64, 64);
        
        // Earth shader with day/night
        this.earthMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;
                varying vec2 vUv;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    vPosition = position;
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;
                varying vec2 vUv;
                uniform float time;
                
                // Simple noise function
                float hash(vec2 p) {
                    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
                }
                
                float noise(vec2 p) {
                    vec2 i = floor(p);
                    vec2 f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(
                        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                        f.y
                    );
                }
                
                void main() {
                    // Ocean color
                    vec3 oceanColor = vec3(0.05, 0.15, 0.4);
                    // Land color
                    vec3 landColor = vec3(0.2, 0.35, 0.15);
                    // Desert
                    vec3 desertColor = vec3(0.6, 0.5, 0.3);
                    
                    // Generate continents using noise
                    float continent = noise(vUv * 8.0);
                    continent = smoothstep(0.4, 0.6, continent);
                    
                    // India region (approximate)
                    float indiaLat = smoothstep(0.35, 0.55, vUv.y) * (1.0 - smoothstep(0.55, 0.65, vUv.y));
                    float indiaLon = smoothstep(0.68, 0.78, vUv.x) * (1.0 - smoothstep(0.78, 0.88, vUv.x));
                    float india = indiaLat * indiaLon;
                    
                    vec3 color = mix(oceanColor, landColor, continent);
                    
                    // Add some desert areas
                    float desert = noise(vUv * 15.0 + 5.0);
                    color = mix(color, desertColor, desert * continent * 0.5);
                    
                    // Highlight India area slightly
                    color = mix(color, vec3(0.3, 0.5, 0.2), india * 0.3);
                    
                    // Day/night shading
                    vec3 sunDir = normalize(vec3(1.0, 0.3, 0.5));
                    float daylight = max(0.0, dot(vNormal, sunDir));
                    daylight = pow(daylight, 0.5);
                    
                    color *= 0.3 + daylight * 0.7;
                    
                    gl_FragColor = vec4(color, 1.0);
                }
            `
        });
        
        this.earth = new THREE.Mesh(geometry, this.earthMaterial);
        this.group.add(this.earth);
    }
    
    createAtmosphere() {
        const geometry = new THREE.SphereGeometry(52, 64, 64);
        const material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                varying vec3 vNormal;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vNormal;
                void main() {
                    float intensity = pow(0.7 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
                    vec3 color = vec3(0.3, 0.6, 1.0) * intensity;
                    gl_FragColor = vec4(color, intensity * 0.8);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            depthWrite: false
        });
        
        this.atmosphere = new THREE.Mesh(geometry, material);
        this.group.add(this.atmosphere);
    }
    
    createClouds() {
        const geometry = new THREE.SphereGeometry(50.5, 64, 64);
        this.cloudMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                uniform float time;
                
                float hash(vec2 p) {
                    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
                }
                
                float noise(vec2 p) {
                    vec2 i = floor(p);
                    vec2 f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(
                        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                        f.y
                    );
                }
                
                float fbm(vec2 p) {
                    float value = 0.0;
                    float amplitude = 0.5;
                    for (int i = 0; i < 5; i++) {
                        value += amplitude * noise(p);
                        p *= 2.0;
                        amplitude *= 0.5;
                    }
                    return value;
                }
                
                void main() {
                    vec2 uv = vUv + vec2(time * 0.01, 0.0);
                    float clouds = fbm(uv * 10.0);
                    clouds = smoothstep(0.4, 0.8, clouds);
                    gl_FragColor = vec4(1.0, 1.0, 1.0, clouds * 0.6);
                }
            `,
            transparent: true,
            depthWrite: false
        });
        
        this.clouds = new THREE.Mesh(geometry, this.cloudMaterial);
        this.group.add(this.clouds);
    }
    
    createCityLights() {
        // Particle system for city lights
        const count = 2000;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        
        for (let i = 0; i < count; i++) {
            // Distribute on sphere surface
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            // Concentrate more on land masses (rough approximation)
            const onLand = Math.random() < 0.3;
            
            if (onLand) {
                const r = 50.1;
                positions.push(
                    r * Math.sin(phi) * Math.cos(theta),
                    r * Math.sin(phi) * Math.sin(theta),
                    r * Math.cos(phi)
                );
                
                // Yellow/orange city lights
                colors.push(1, 0.9, 0.5);
            }
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        
        const material = new THREE.PointsMaterial({
            size: 0.3,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });
        
        this.cityLights = new THREE.Points(geometry, material);
        this.group.add(this.cityLights);
    }
    
    update(deltaTime) {
        this.time += deltaTime;
        
        if (this.earthMaterial) {
            this.earthMaterial.uniforms.time.value = this.time;
        }
        if (this.cloudMaterial) {
            this.cloudMaterial.uniforms.time.value = this.time;
        }
        
        // Slowly rotate Earth
        this.earth.rotation.y += deltaTime * 0.02;
        this.clouds.rotation.y += deltaTime * 0.025;
    }
}

/**
 * Launch effects - fire, smoke, shockwaves
 */
class LaunchEffects {
    constructor() {
        this.group = new THREE.Group();
        this.time = 0;
        this.isLaunching = false;
        
        this.createLaunchPad();
        this.createRocketFlame();
        this.createSmoke();
        this.createShockwave();
    }
    
    createLaunchPad() {
        // Simple launch pad structure
        const padGeometry = new THREE.CylinderGeometry(2, 3, 1, 32);
        const padMaterial = new THREE.MeshStandardMaterial({
            color: 0x444444,
            metalness: 0.8,
            roughness: 0.3
        });
        const pad = new THREE.Mesh(padGeometry, padMaterial);
        pad.position.y = -0.5;
        this.group.add(pad);
        
        // Tower
        const towerGeometry = new THREE.BoxGeometry(0.5, 8, 0.5);
        const towerMaterial = new THREE.MeshStandardMaterial({
            color: 0xff4400,
            emissive: 0x331100
        });
        const tower = new THREE.Mesh(towerGeometry, towerMaterial);
        tower.position.set(2, 4, 0);
        this.group.add(tower);
        
        // Ground
        const groundGeometry = new THREE.PlaneGeometry(50, 50);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x333322,
            roughness: 0.9
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -1;
        this.group.add(ground);
        
        // Lights
        const light1 = new THREE.PointLight(0xffaa00, 2, 20);
        light1.position.set(0, 5, 5);
        this.group.add(light1);
        
        const light2 = new THREE.PointLight(0x00aaff, 1, 30);
        light2.position.set(-5, 10, 0);
        this.group.add(light2);
    }
    
    createRocketFlame() {
        // Flame cone
        const flameGeometry = new THREE.ConeGeometry(1, 8, 32, 1, true);
        this.flameMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                intensity: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vPosition;
                uniform float time;
                uniform float intensity;
                void main() {
                    vUv = uv;
                    vPosition = position;
                    
                    // Add turbulence
                    vec3 pos = position;
                    pos.x += sin(time * 20.0 + position.y * 5.0) * 0.2 * intensity;
                    pos.z += cos(time * 15.0 + position.y * 4.0) * 0.2 * intensity;
                    
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying vec3 vPosition;
                uniform float time;
                uniform float intensity;
                
                void main() {
                    float gradient = 1.0 - vUv.y;
                    
                    // Core (white-hot)
                    vec3 coreColor = vec3(1.0, 1.0, 0.9);
                    // Mid (yellow-orange)
                    vec3 midColor = vec3(1.0, 0.6, 0.1);
                    // Outer (red-orange)
                    vec3 outerColor = vec3(1.0, 0.2, 0.0);
                    
                    float dist = length(vPosition.xz) / 1.0;
                    vec3 color = mix(coreColor, midColor, dist);
                    color = mix(color, outerColor, pow(dist, 2.0));
                    
                    // Flickering
                    float flicker = 0.8 + 0.2 * sin(time * 50.0 + vUv.y * 20.0);
                    
                    float alpha = gradient * intensity * flicker;
                    
                    gl_FragColor = vec4(color * 2.0, alpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        
        this.flame = new THREE.Mesh(flameGeometry, this.flameMaterial);
        this.flame.rotation.x = Math.PI;
        this.flame.position.y = -5;
        this.flame.visible = false;
        this.group.add(this.flame);
        
        // Flame light
        this.flameLight = new THREE.PointLight(0xff6600, 0, 50);
        this.flameLight.position.y = -3;
        this.group.add(this.flameLight);
    }
    
    createSmoke() {
        const smokeCount = 500;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];
        
        for (let i = 0; i < smokeCount; i++) {
            positions.push(
                (Math.random() - 0.5) * 2,
                -1,
                (Math.random() - 0.5) * 2
            );
            velocities.push(
                (Math.random() - 0.5) * 0.5,
                Math.random() * 0.5 + 0.2,
                (Math.random() - 0.5) * 0.5
            );
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        this.smokeVelocities = velocities;
        
        const material = new THREE.PointsMaterial({
            size: 0.8,
            color: 0x888888,
            transparent: true,
            opacity: 0.4,
            depthWrite: false
        });
        
        this.smoke = new THREE.Points(geometry, material);
        this.smoke.visible = false;
        this.group.add(this.smoke);
    }
    
    createShockwave() {
        const geometry = new THREE.RingGeometry(0.1, 1, 64);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide
        });
        
        this.shockwave = new THREE.Mesh(geometry, material);
        this.shockwave.rotation.x = -Math.PI / 2;
        this.shockwave.position.y = -0.5;
        this.shockwave.visible = false;
        this.shockwaveScale = 0;
        this.group.add(this.shockwave);
    }
    
    startLaunch() {
        this.isLaunching = true;
        this.launchTime = 0;
        this.flame.visible = true;
        this.smoke.visible = true;
        this.shockwave.visible = true;
        this.shockwaveScale = 0;
    }
    
    update(deltaTime, launchProgress) {
        this.time += deltaTime;
        
        if (!this.isLaunching) return;
        
        this.launchTime += deltaTime;
        
        // Flame intensity ramps up
        const flameIntensity = Math.min(1, this.launchTime * 2);
        if (this.flameMaterial) {
            this.flameMaterial.uniforms.time.value = this.time;
            this.flameMaterial.uniforms.intensity.value = flameIntensity;
        }
        
        // Flame light
        this.flameLight.intensity = flameIntensity * 5;
        
        // Scale flame with progress
        const flameScale = 1 + launchProgress * 2;
        this.flame.scale.set(flameScale, flameScale * (1 + launchProgress), flameScale);
        
        // Update smoke particles
        if (this.smoke.visible) {
            const positions = this.smoke.geometry.attributes.position.array;
            for (let i = 0; i < positions.length; i += 3) {
                const idx = i / 3;
                positions[i] += this.smokeVelocities[idx * 3] * deltaTime * 10;
                positions[i + 1] += this.smokeVelocities[idx * 3 + 1] * deltaTime * 5;
                positions[i + 2] += this.smokeVelocities[idx * 3 + 2] * deltaTime * 10;
                
                // Reset particles
                if (positions[i + 1] > 10 || Math.abs(positions[i]) > 10) {
                    positions[i] = (Math.random() - 0.5) * 2;
                    positions[i + 1] = -1;
                    positions[i + 2] = (Math.random() - 0.5) * 2;
                }
            }
            this.smoke.geometry.attributes.position.needsUpdate = true;
        }
        
        // Shockwave expands
        this.shockwaveScale += deltaTime * 20;
        this.shockwave.scale.set(this.shockwaveScale, this.shockwaveScale, 1);
        this.shockwave.material.opacity = Math.max(0, 0.5 - this.shockwaveScale * 0.02);
    }
}

/**
 * Main EarthLaunch class
 */
export class EarthLaunch {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.group = new THREE.Group();
        
        this.earth = null;
        this.launchEffects = null;
        this.spacecraft = null;
        
        this.isActive = false;
        this.launchProgress = 0;
        this.launchDuration = 6.0; // 6 seconds
        this.launchTime = 0;
        
        // Camera positions for cinematic launch
        this.cameraStartPos = new THREE.Vector3(5, 3, 10);
        this.cameraMidPos = new THREE.Vector3(0, 20, 30);
        this.cameraEndPos = new THREE.Vector3(0, 100, 200);
        
        // Spacecraft positions
        this.spacecraftStartPos = new THREE.Vector3(0, 2, 0);
        this.spacecraftEndPos = new THREE.Vector3(0, 500, 0);
        
        this.init();
    }
    
    init() {
        // Create Earth (positioned so Bangalore area faces camera initially)
        this.earth = new Earth();
        this.earth.group.position.set(0, -50, -100);
        this.earth.earth.rotation.y = Math.PI * 0.5; // Rotate to show India
        this.group.add(this.earth.group);
        
        // Create launch effects
        this.launchEffects = new LaunchEffects();
        this.launchEffects.group.position.copy(this.spacecraftStartPos);
        this.group.add(this.launchEffects.group);
        
        // Ambient light for Earth
        const ambient = new THREE.AmbientLight(0x222244, 0.5);
        this.group.add(ambient);
        
        // Sun light
        const sunLight = new THREE.DirectionalLight(0xffffee, 1.5);
        sunLight.position.set(100, 50, 50);
        this.group.add(sunLight);
        
        // Stars background
        this.createStars();
    }
    
    createStars() {
        const count = 3000;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        
        for (let i = 0; i < count; i++) {
            const r = 800;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            positions.push(
                r * Math.sin(phi) * Math.cos(theta),
                r * Math.sin(phi) * Math.sin(theta),
                r * Math.cos(phi)
            );
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        
        const material = new THREE.PointsMaterial({
            size: 1,
            color: 0xffffff,
            transparent: true,
            opacity: 0.8,
            sizeAttenuation: false
        });
        
        this.stars = new THREE.Points(geometry, material);
        this.group.add(this.stars);
    }
    
    /**
     * Start the launch sequence
     */
    startLaunch(spacecraftGroup) {
        this.isActive = true;
        this.launchTime = 0;
        this.launchProgress = 0;
        this.spacecraft = spacecraftGroup;
        
        // Position spacecraft at launch pad
        if (this.spacecraft) {
            this.spacecraft.position.copy(this.spacecraftStartPos);
            this.spacecraft.rotation.set(0, 0, 0);
            this.spacecraft.scale.setScalar(0.3); // Smaller at launch
        }
        
        // Start launch effects
        this.launchEffects.startLaunch();
        
        // Add to scene
        this.scene.add(this.group);
        
        // Set initial camera position
        this.camera.position.copy(this.cameraStartPos);
        this.camera.lookAt(this.spacecraftStartPos);
    }
    
    /**
     * Update launch sequence
     * @returns {boolean} true if launch is complete
     */
    update(deltaTime) {
        if (!this.isActive) return false;
        
        this.launchTime += deltaTime;
        this.launchProgress = Math.min(1, this.launchTime / this.launchDuration);
        
        // Update Earth
        this.earth.update(deltaTime);
        
        // Update launch effects
        this.launchEffects.update(deltaTime, this.launchProgress);
        
        // Exponential spacecraft movement (slow start, fast end)
        const easeOutExpo = 1 - Math.pow(2, -10 * this.launchProgress);
        const spacecraftY = this.spacecraftStartPos.y + 
            (this.spacecraftEndPos.y - this.spacecraftStartPos.y) * easeOutExpo;
        
        if (this.spacecraft) {
            this.spacecraft.position.y = spacecraftY;
            
            // Slight rotation during launch
            this.spacecraft.rotation.z = Math.sin(this.launchTime * 2) * 0.05;
            
            // Scale up as it launches
            const scale = 0.3 + this.launchProgress * 0.2;
            this.spacecraft.scale.setScalar(scale);
        }
        
        // Move launch effects with spacecraft initially
        if (this.launchProgress < 0.3) {
            this.launchEffects.group.position.y = spacecraftY;
        }
        
        // Cinematic camera movement
        this.updateCamera();
        
        // Check if launch is complete
        if (this.launchProgress >= 1) {
            this.complete();
            return true;
        }
        
        return false;
    }
    
    /**
     * Update camera for cinematic effect
     */
    updateCamera() {
        const p = this.launchProgress;
        
        // Camera follows spacecraft with dramatic angles
        if (p < 0.3) {
            // Close-up at launch pad
            const t = p / 0.3;
            this.camera.position.lerpVectors(this.cameraStartPos, this.cameraMidPos, t);
        } else if (p < 0.7) {
            // Pull back and up
            const t = (p - 0.3) / 0.4;
            this.camera.position.lerpVectors(this.cameraMidPos, this.cameraEndPos, t);
        } else {
            // Final dramatic pullback
            const t = (p - 0.7) / 0.3;
            const finalPos = new THREE.Vector3(0, 200, 400);
            this.camera.position.lerpVectors(this.cameraEndPos, finalPos, t);
        }
        
        // Always look at spacecraft
        if (this.spacecraft) {
            this.camera.lookAt(this.spacecraft.position);
        }
        
        // Add shake during intense parts
        if (p > 0.1 && p < 0.5) {
            const shake = (0.5 - Math.abs(p - 0.3)) * 2;
            this.camera.position.x += (Math.random() - 0.5) * shake;
            this.camera.position.y += (Math.random() - 0.5) * shake * 0.5;
        }
    }
    
    /**
     * Complete launch sequence
     */
    complete() {
        this.isActive = false;
        
        // Remove from scene
        this.scene.remove(this.group);
        
        // Reset spacecraft
        if (this.spacecraft) {
            this.spacecraft.scale.setScalar(0.5);
        }
    }
    
    /**
     * Check if launch is active
     */
    getIsActive() {
        return this.isActive;
    }
    
    /**
     * Get launch progress (0-1)
     */
    getProgress() {
        return this.launchProgress;
    }
    
    /**
     * Dispose resources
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
