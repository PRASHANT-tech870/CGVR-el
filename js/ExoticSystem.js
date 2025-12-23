/**
 * ExoticSystem.js
 * Creates an exotic cosmic system with:
 * - Black holes with accretion disks
 * - White holes
 * - Pulsars with rotating beams
 * - Neutron stars
 * - Magnetars with magnetic field lines
 * - Orbiting planets
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";

/**
 * Black Hole with accretion disk and gravitational lensing effect
 */
class BlackHole {
    constructor(config) {
        this.group = new THREE.Group();
        this.size = config.size || 8;
        this.position = config.position || new THREE.Vector3(0, 0, 0);
        this.time = 0;
        
        this.createEventHorizon();
        this.createAccretionDisk();
        this.createGravitationalLensing();
        this.createPhotonSphere();
        
        this.group.position.copy(this.position);
    }
    
    createEventHorizon() {
        // Pure black sphere - the event horizon
        const geometry = new THREE.SphereGeometry(this.size, 64, 64);
        const material = new THREE.MeshBasicMaterial({
            color: 0x000000
        });
        this.eventHorizon = new THREE.Mesh(geometry, material);
        this.group.add(this.eventHorizon);
        
        // Inner dark glow
        const glowGeometry = new THREE.SphereGeometry(this.size * 1.05, 64, 64);
        const glowMaterial = new THREE.ShaderMaterial({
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
                uniform float time;
                void main() {
                    float intensity = pow(0.6 - dot(vNormal, vec3(0, 0, 1.0)), 4.0);
                    vec3 color = vec3(0.1, 0.0, 0.15) * intensity;
                    gl_FragColor = vec4(color, intensity * 0.5);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            depthWrite: false
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.group.add(glow);
    }
    
    createAccretionDisk() {
        // Accretion disk with shader
        const diskGeometry = new THREE.RingGeometry(this.size * 1.5, this.size * 4, 128, 32);
        
        this.diskMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                innerRadius: { value: this.size * 1.5 },
                outerRadius: { value: this.size * 4 }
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
                uniform float time;
                uniform float innerRadius;
                uniform float outerRadius;
                varying vec2 vUv;
                varying vec3 vPosition;
                
                void main() {
                    float dist = length(vPosition.xy);
                    float normalizedDist = (dist - innerRadius) / (outerRadius - innerRadius);
                    
                    // Rotation animation
                    float angle = atan(vPosition.y, vPosition.x);
                    float rotatedAngle = angle + time * (2.0 - normalizedDist);
                    
                    // Hot inner region to cooler outer
                    vec3 innerColor = vec3(1.0, 0.9, 0.7); // White-hot
                    vec3 midColor = vec3(1.0, 0.5, 0.1);   // Orange
                    vec3 outerColor = vec3(0.8, 0.2, 0.1); // Red
                    
                    vec3 color;
                    if (normalizedDist < 0.3) {
                        color = mix(innerColor, midColor, normalizedDist / 0.3);
                    } else {
                        color = mix(midColor, outerColor, (normalizedDist - 0.3) / 0.7);
                    }
                    
                    // Swirling pattern
                    float swirl = sin(rotatedAngle * 8.0 + normalizedDist * 10.0) * 0.5 + 0.5;
                    swirl *= sin(rotatedAngle * 3.0 - time * 2.0) * 0.3 + 0.7;
                    
                    color *= 0.7 + swirl * 0.3;
                    
                    // Brightness falloff
                    float brightness = 1.0 - normalizedDist * 0.5;
                    brightness *= 1.0 + 0.2 * sin(time * 3.0 + angle * 2.0);
                    
                    float alpha = brightness * (1.0 - normalizedDist * 0.3);
                    
                    gl_FragColor = vec4(color * brightness, alpha);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        
        this.accretionDisk = new THREE.Mesh(diskGeometry, this.diskMaterial);
        this.accretionDisk.rotation.x = Math.PI / 2 + 0.3; // Tilt for better view
        this.group.add(this.accretionDisk);
    }
    
    createGravitationalLensing() {
        // Ring around black hole showing gravitational lensing
        const lensGeometry = new THREE.TorusGeometry(this.size * 1.2, 0.3, 16, 100);
        const lensMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.3
        });
        const lensRing = new THREE.Mesh(lensGeometry, lensMaterial);
        lensRing.rotation.x = Math.PI / 2;
        this.group.add(lensRing);
    }
    
    createPhotonSphere() {
        // Photon sphere - light orbiting the black hole
        const sphereGeometry = new THREE.TorusGeometry(this.size * 1.5, 0.15, 8, 64);
        const sphereMaterial = new THREE.MeshBasicMaterial({
            color: 0x88aaff,
            transparent: true,
            opacity: 0.6
        });
        this.photonSphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        this.photonSphere.rotation.x = Math.PI / 2;
        this.group.add(this.photonSphere);
    }
    
    update(deltaTime) {
        this.time += deltaTime;
        
        if (this.diskMaterial) {
            this.diskMaterial.uniforms.time.value = this.time;
        }
        
        // Rotate photon sphere
        if (this.photonSphere) {
            this.photonSphere.rotation.z += deltaTime * 2;
        }
        
        // Slowly rotate accretion disk
        if (this.accretionDisk) {
            this.accretionDisk.rotation.z += deltaTime * 0.5;
        }
    }
}

/**
 * White Hole - opposite of black hole, emitting matter/energy
 */
class WhiteHole {
    constructor(config) {
        this.group = new THREE.Group();
        this.size = config.size || 5;
        this.position = config.position || new THREE.Vector3(0, 0, 0);
        this.time = 0;
        
        this.createCore();
        this.createEmissionJets();
        this.createGlow();
        
        this.group.position.copy(this.position);
    }
    
    createCore() {
        const geometry = new THREE.SphereGeometry(this.size, 64, 64);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff
        });
        this.core = new THREE.Mesh(geometry, material);
        this.group.add(this.core);
        
        // Point light
        const light = new THREE.PointLight(0xffffff, 3, 200);
        this.group.add(light);
    }
    
    createEmissionJets() {
        // Particles being emitted
        const particleCount = 1000;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const velocities = [];
        
        for (let i = 0; i < particleCount; i++) {
            // Start from center
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const r = this.size + Math.random() * this.size * 3;
            
            positions.push(
                Math.sin(phi) * Math.cos(theta) * r,
                Math.sin(phi) * Math.sin(theta) * r,
                Math.cos(phi) * r
            );
            
            colors.push(1, 1, 1); // White
            velocities.push(
                Math.sin(phi) * Math.cos(theta),
                Math.sin(phi) * Math.sin(theta),
                Math.cos(phi)
            );
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        this.particleVelocities = velocities;
        
        const material = new THREE.PointsMaterial({
            size: 0.3,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });
        
        this.particles = new THREE.Points(geometry, material);
        this.group.add(this.particles);
    }
    
    createGlow() {
        const glowGeometry = new THREE.SphereGeometry(this.size * 2, 32, 32);
        const glowMaterial = new THREE.ShaderMaterial({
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
                uniform float time;
                void main() {
                    float intensity = pow(0.7 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
                    float pulse = 0.8 + 0.2 * sin(time * 3.0);
                    vec3 color = vec3(1.0, 1.0, 0.9) * intensity * pulse;
                    gl_FragColor = vec4(color, intensity * 0.5);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            depthWrite: false
        });
        this.glowMaterial = glowMaterial;
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.group.add(glow);
    }
    
    update(deltaTime) {
        this.time += deltaTime;
        
        if (this.glowMaterial) {
            this.glowMaterial.uniforms.time.value = this.time;
        }
        
        // Animate particles outward
        if (this.particles) {
            const positions = this.particles.geometry.attributes.position.array;
            for (let i = 0; i < positions.length; i += 3) {
                const idx = i / 3;
                positions[i] += this.particleVelocities[idx * 3] * deltaTime * 10;
                positions[i + 1] += this.particleVelocities[idx * 3 + 1] * deltaTime * 10;
                positions[i + 2] += this.particleVelocities[idx * 3 + 2] * deltaTime * 10;
                
                // Reset if too far
                const dist = Math.sqrt(positions[i] ** 2 + positions[i + 1] ** 2 + positions[i + 2] ** 2);
                if (dist > this.size * 5) {
                    positions[i] = this.particleVelocities[idx * 3] * this.size;
                    positions[i + 1] = this.particleVelocities[idx * 3 + 1] * this.size;
                    positions[i + 2] = this.particleVelocities[idx * 3 + 2] * this.size;
                }
            }
            this.particles.geometry.attributes.position.needsUpdate = true;
        }
        
        // Pulse core
        const pulse = 1 + Math.sin(this.time * 2) * 0.1;
        this.core.scale.setScalar(pulse);
    }
}

/**
 * Pulsar - rotating neutron star with emission beams
 */
class Pulsar {
    constructor(config) {
        this.group = new THREE.Group();
        this.size = config.size || 2;
        this.position = config.position || new THREE.Vector3(0, 0, 0);
        this.rotationSpeed = config.rotationSpeed || 5;
        this.time = 0;
        
        this.createCore();
        this.createEmissionBeams();
        this.createMagneticFieldLines();
        
        this.group.position.copy(this.position);
    }
    
    createCore() {
        // Rapidly rotating neutron star
        const geometry = new THREE.SphereGeometry(this.size, 32, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0x88ccff
        });
        this.core = new THREE.Mesh(geometry, material);
        this.group.add(this.core);
        
        // Glow
        const glowGeometry = new THREE.SphereGeometry(this.size * 1.3, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x4488ff,
            transparent: true,
            opacity: 0.3,
            side: THREE.BackSide
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.group.add(glow);
        
        // Light
        const light = new THREE.PointLight(0x4488ff, 2, 100);
        this.group.add(light);
    }
    
    createEmissionBeams() {
        // Two opposing beams
        const beamLength = 50;
        const beamGeometry = new THREE.ConeGeometry(2, beamLength, 32, 1, true);
        
        this.beamMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                beamColor: { value: new THREE.Color(0x00aaff) }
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
                uniform float time;
                uniform vec3 beamColor;
                varying vec2 vUv;
                varying vec3 vPosition;
                
                void main() {
                    float dist = length(vPosition.xy);
                    float intensity = 1.0 - vUv.y;
                    intensity *= 1.0 - dist * 0.3;
                    
                    // Pulsing effect
                    intensity *= 0.7 + 0.3 * sin(time * 20.0 + vUv.y * 10.0);
                    
                    vec3 color = beamColor * intensity * 2.0;
                    gl_FragColor = vec4(color, intensity * 0.8);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        
        // Top beam
        this.topBeam = new THREE.Mesh(beamGeometry, this.beamMaterial);
        this.topBeam.position.y = beamLength / 2 + this.size;
        this.group.add(this.topBeam);
        
        // Bottom beam
        this.bottomBeam = new THREE.Mesh(beamGeometry.clone(), this.beamMaterial);
        this.bottomBeam.position.y = -beamLength / 2 - this.size;
        this.bottomBeam.rotation.z = Math.PI;
        this.group.add(this.bottomBeam);
        
        // Beam container for rotation
        this.beamContainer = new THREE.Group();
        this.beamContainer.add(this.topBeam);
        this.beamContainer.add(this.bottomBeam);
        this.group.add(this.beamContainer);
    }
    
    createMagneticFieldLines() {
        const lineCount = 8;
        const material = new THREE.LineBasicMaterial({
            color: 0x4466aa,
            transparent: true,
            opacity: 0.3
        });
        
        for (let i = 0; i < lineCount; i++) {
            const points = [];
            const angle = (i / lineCount) * Math.PI * 2;
            
            for (let t = -1; t <= 1; t += 0.1) {
                const r = this.size * 2 * (1 - t * t) + this.size;
                points.push(new THREE.Vector3(
                    Math.cos(angle) * r,
                    t * 15,
                    Math.sin(angle) * r
                ));
            }
            
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const line = new THREE.Line(geometry, material);
            this.group.add(line);
        }
    }
    
    update(deltaTime) {
        this.time += deltaTime;
        
        if (this.beamMaterial) {
            this.beamMaterial.uniforms.time.value = this.time;
        }
        
        // Rotate beams rapidly
        if (this.beamContainer) {
            this.beamContainer.rotation.y += this.rotationSpeed * deltaTime;
            this.beamContainer.rotation.x = Math.sin(this.time * 0.5) * 0.2;
        }
        
        // Rotate core
        this.core.rotation.y += deltaTime * 10;
    }
}

/**
 * Neutron Star - dense, hot, with surface features
 */
class NeutronStar {
    constructor(config) {
        this.group = new THREE.Group();
        this.size = config.size || 1.5;
        this.position = config.position || new THREE.Vector3(0, 0, 0);
        this.time = 0;
        
        this.createCore();
        this.createHotspots();
        this.createGlow();
        
        this.group.position.copy(this.position);
    }
    
    createCore() {
        const geometry = new THREE.SphereGeometry(this.size, 64, 64);
        
        this.coreMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;
                void main() {
                    vNormal = normal;
                    vPosition = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float time;
                varying vec3 vNormal;
                varying vec3 vPosition;
                
                void main() {
                    // Hot surface with variations
                    vec3 baseColor = vec3(0.8, 0.9, 1.0);
                    
                    // Surface hotspots
                    float hotspot1 = smoothstep(0.8, 1.0, dot(vNormal, vec3(1, 0, 0)));
                    float hotspot2 = smoothstep(0.8, 1.0, dot(vNormal, vec3(-0.5, 0.8, 0)));
                    
                    vec3 color = baseColor;
                    color = mix(color, vec3(1.0, 0.9, 0.8), hotspot1);
                    color = mix(color, vec3(1.0, 0.85, 0.7), hotspot2);
                    
                    // Pulsing
                    color *= 0.9 + 0.1 * sin(time * 5.0);
                    
                    gl_FragColor = vec4(color, 1.0);
                }
            `
        });
        
        this.core = new THREE.Mesh(geometry, this.coreMaterial);
        this.group.add(this.core);
        
        // Light
        const light = new THREE.PointLight(0xaaccff, 1.5, 80);
        this.group.add(light);
    }
    
    createHotspots() {
        // Bright spots on surface
        const spotGeometry = new THREE.SphereGeometry(this.size * 0.2, 16, 16);
        const spotMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.8
        });
        
        const spot1 = new THREE.Mesh(spotGeometry, spotMaterial);
        spot1.position.set(this.size * 0.9, 0, 0);
        this.core.add(spot1);
        
        const spot2 = new THREE.Mesh(spotGeometry, spotMaterial);
        spot2.position.set(-this.size * 0.5, this.size * 0.7, 0);
        this.core.add(spot2);
    }
    
    createGlow() {
        const glowGeometry = new THREE.SphereGeometry(this.size * 1.5, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x88aaff,
            transparent: true,
            opacity: 0.2,
            side: THREE.BackSide
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.group.add(glow);
    }
    
    update(deltaTime) {
        this.time += deltaTime;
        
        if (this.coreMaterial) {
            this.coreMaterial.uniforms.time.value = this.time;
        }
        
        // Rapid rotation
        this.core.rotation.y += deltaTime * 3;
    }
}

/**
 * Magnetar - neutron star with extremely powerful magnetic field
 */
class Magnetar {
    constructor(config) {
        this.group = new THREE.Group();
        this.size = config.size || 2;
        this.position = config.position || new THREE.Vector3(0, 0, 0);
        this.time = 0;
        
        this.createCore();
        this.createMagneticField();
        this.createEnergyBursts();
        
        this.group.position.copy(this.position);
    }
    
    createCore() {
        const geometry = new THREE.SphereGeometry(this.size, 32, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0xcc88ff
        });
        this.core = new THREE.Mesh(geometry, material);
        this.group.add(this.core);
        
        // Intense glow
        const glowGeometry = new THREE.SphereGeometry(this.size * 1.5, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x8844ff,
            transparent: true,
            opacity: 0.4,
            side: THREE.BackSide
        });
        this.group.add(new THREE.Mesh(glowGeometry, glowMaterial));
        
        // Light
        const light = new THREE.PointLight(0xaa66ff, 2, 100);
        this.group.add(light);
    }
    
    createMagneticField() {
        // Dramatic magnetic field lines
        this.fieldLines = [];
        const lineMaterial = new THREE.LineBasicMaterial({
            color: 0xaa44ff,
            transparent: true,
            opacity: 0.6
        });
        
        for (let i = 0; i < 16; i++) {
            const points = [];
            const angle = (i / 16) * Math.PI * 2;
            
            for (let t = -1; t <= 1; t += 0.05) {
                const r = this.size * 4 * Math.pow(1 - t * t, 0.5) + this.size;
                const twist = t * 2 + Math.sin(t * 5) * 0.3;
                points.push(new THREE.Vector3(
                    Math.cos(angle + twist) * r,
                    t * 25,
                    Math.sin(angle + twist) * r
                ));
            }
            
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const line = new THREE.Line(geometry, lineMaterial);
            this.fieldLines.push(line);
            this.group.add(line);
        }
    }
    
    createEnergyBursts() {
        // Particles along field lines
        const particleCount = 500;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const t = (Math.random() - 0.5) * 2;
            const r = this.size * 3 * Math.pow(1 - t * t, 0.5) + this.size;
            
            positions.push(
                Math.cos(angle) * r,
                t * 20,
                Math.sin(angle) * r
            );
            
            // Purple to white
            const intensity = Math.random();
            colors.push(0.7 + intensity * 0.3, 0.3 + intensity * 0.7, 1);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        
        const material = new THREE.PointsMaterial({
            size: 0.4,
            vertexColors: true,
            transparent: true,
            opacity: 0.7,
            blending: THREE.AdditiveBlending
        });
        
        this.particles = new THREE.Points(geometry, material);
        this.group.add(this.particles);
    }
    
    update(deltaTime) {
        this.time += deltaTime;
        
        // Rotate core rapidly
        this.core.rotation.y += deltaTime * 5;
        
        // Animate particles
        if (this.particles) {
            const positions = this.particles.geometry.attributes.position.array;
            for (let i = 0; i < positions.length; i += 3) {
                positions[i + 1] += deltaTime * 15 * (Math.random() > 0.5 ? 1 : -1);
                
                if (Math.abs(positions[i + 1]) > 25) {
                    positions[i + 1] = 0;
                }
            }
            this.particles.geometry.attributes.position.needsUpdate = true;
        }
        
        // Pulsate field lines
        this.fieldLines.forEach((line, i) => {
            line.rotation.y = Math.sin(this.time * 0.5 + i) * 0.1;
        });
    }
}

/**
 * Planet for exotic system
 */
class ExoticPlanet {
    constructor(config) {
        this.group = new THREE.Group();
        this.orbitRadius = config.orbitRadius || 30;
        this.orbitSpeed = config.orbitSpeed || 0.1;
        this.orbitCenter = config.orbitCenter || new THREE.Vector3(0, 0, 0);
        this.size = config.size || 2;
        this.color = config.color || 0x888888;
        this.orbitAngle = Math.random() * Math.PI * 2;
        this.hasRings = config.hasRings || false;
        
        this.createPlanet(config);
        if (this.hasRings) {
            this.createRings(config.ringColor || 0xaaaaaa);
        }
    }
    
    createPlanet(config) {
        const geometry = new THREE.IcosahedronGeometry(this.size, 3);
        const material = new THREE.MeshStandardMaterial({
            color: this.color,
            roughness: config.roughness || 0.7,
            metalness: config.metalness || 0.2,
            emissive: config.emissive || 0x000000,
            emissiveIntensity: config.emissiveIntensity || 0
        });
        
        this.mesh = new THREE.Mesh(geometry, material);
        this.group.add(this.mesh);
    }
    
    createRings(ringColor) {
        const innerRadius = this.size * 1.5;
        const outerRadius = this.size * 2.5;
        
        const ringGeometry = new THREE.RingGeometry(innerRadius, outerRadius, 64);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: ringColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.5
        });
        
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        this.mesh.add(ring);
    }
    
    update(deltaTime) {
        this.orbitAngle += this.orbitSpeed * deltaTime;
        
        this.group.position.x = this.orbitCenter.x + Math.cos(this.orbitAngle) * this.orbitRadius;
        this.group.position.z = this.orbitCenter.z + Math.sin(this.orbitAngle) * this.orbitRadius;
        this.group.position.y = this.orbitCenter.y + Math.sin(this.orbitAngle * 2) * 5;
        
        this.mesh.rotation.y += deltaTime * 0.5;
    }
}

/**
 * Main ExoticSystem class
 */
export class ExoticSystem {
    constructor(config = {}) {
        this.group = new THREE.Group();
        this.name = config.name || 'Exotic System';
        this.position = config.position || new THREE.Vector3(0, 0, -1000);
        this.visible = config.visible !== false;
        
        this.blackHole = null;
        this.whiteHole = null;
        this.pulsar = null;
        this.neutronStar = null;
        this.magnetar = null;
        this.planets = [];
        this.starfield = null;
        
        this.createSystem();
        this.group.position.copy(this.position);
        this.group.visible = this.visible;
    }
    
    createSystem() {
        // Central Black Hole
        this.blackHole = new BlackHole({
            size: 10,
            position: new THREE.Vector3(0, 0, 0)
        });
        this.group.add(this.blackHole.group);
        
        // White Hole at distance
        this.whiteHole = new WhiteHole({
            size: 6,
            position: new THREE.Vector3(80, 20, -40)
        });
        this.group.add(this.whiteHole.group);
        
        // Pulsar
        this.pulsar = new Pulsar({
            size: 2,
            position: new THREE.Vector3(-60, -15, 50),
            rotationSpeed: 4
        });
        this.group.add(this.pulsar.group);
        
        // Neutron Star
        this.neutronStar = new NeutronStar({
            size: 1.5,
            position: new THREE.Vector3(50, 30, 60)
        });
        this.group.add(this.neutronStar.group);
        
        // Magnetar
        this.magnetar = new Magnetar({
            size: 2.5,
            position: new THREE.Vector3(-40, -30, -60)
        });
        this.group.add(this.magnetar.group);
        
        // Planets orbiting various objects
        const planetConfigs = [
            { orbitRadius: 40, orbitCenter: new THREE.Vector3(0, 0, 0), size: 3, color: 0x664422, orbitSpeed: 0.08 },
            { orbitRadius: 55, orbitCenter: new THREE.Vector3(0, 0, 0), size: 2, color: 0x446688, orbitSpeed: 0.05, hasRings: true, ringColor: 0x667788 },
            { orbitRadius: 25, orbitCenter: new THREE.Vector3(80, 20, -40), size: 1.5, color: 0x888866, orbitSpeed: 0.15 },
            { orbitRadius: 30, orbitCenter: new THREE.Vector3(-60, -15, 50), size: 1.8, color: 0x556677, orbitSpeed: 0.12 },
            { orbitRadius: 20, orbitCenter: new THREE.Vector3(50, 30, 60), size: 1.2, color: 0x775544, orbitSpeed: 0.2 },
            { orbitRadius: 70, orbitCenter: new THREE.Vector3(0, 0, 0), size: 4, color: 0x998877, orbitSpeed: 0.03, hasRings: true, ringColor: 0xaabbcc },
            { orbitRadius: 90, orbitCenter: new THREE.Vector3(0, 0, 0), size: 2.5, color: 0x445566, orbitSpeed: 0.02 },
            { orbitRadius: 35, orbitCenter: new THREE.Vector3(-40, -30, -60), size: 1.5, color: 0x776655, orbitSpeed: 0.1 }
        ];
        
        planetConfigs.forEach(config => {
            const planet = new ExoticPlanet(config);
            this.planets.push(planet);
            this.group.add(planet.group);
        });
        
        // Starfield
        this.createStarfield();
        
        // Ambient lighting
        const ambient = new THREE.AmbientLight(0x220022, 0.3);
        this.group.add(ambient);
    }
    
    createStarfield() {
        const count = 5000;
        const radius = 600;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        
        for (let i = 0; i < count; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            positions.push(
                radius * Math.sin(phi) * Math.cos(theta),
                radius * Math.sin(phi) * Math.sin(theta),
                radius * Math.cos(phi)
            );
            
            // Darker, more colorful stars
            const colorChoice = Math.random();
            if (colorChoice < 0.4) {
                colors.push(1, 1, 1);
            } else if (colorChoice < 0.6) {
                colors.push(0.7, 0.8, 1);
            } else if (colorChoice < 0.8) {
                colors.push(1, 0.7, 0.5);
            } else {
                colors.push(0.8, 0.6, 1);
            }
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        
        const material = new THREE.PointsMaterial({
            size: 1,
            vertexColors: true,
            transparent: true,
            opacity: 0.7,
            sizeAttenuation: false
        });
        
        this.starfield = new THREE.Points(geometry, material);
        this.group.add(this.starfield);
    }
    
    update(deltaTime) {
        if (!this.visible) return;
        
        if (this.blackHole) this.blackHole.update(deltaTime);
        if (this.whiteHole) this.whiteHole.update(deltaTime);
        if (this.pulsar) this.pulsar.update(deltaTime);
        if (this.neutronStar) this.neutronStar.update(deltaTime);
        if (this.magnetar) this.magnetar.update(deltaTime);
        
        this.planets.forEach(planet => planet.update(deltaTime));
        
        if (this.starfield) {
            this.starfield.rotation.y += 0.00005 * deltaTime;
        }
    }
    
    setVisible(visible) {
        this.visible = visible;
        this.group.visible = visible;
    }
    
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

/**
 * Factory function to create the exotic system
 */
export function createExoticSystem() {
    return new ExoticSystem({
        name: 'Gargantua System',
        position: new THREE.Vector3(0, 0, -1000),
        visible: false
    });
}
