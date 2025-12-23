/**
 * SolarSystem.js
 * Creates complete solar systems with:
 * - Central star with glow shader
 * - Orbiting planets with varied properties
 * - Asteroid belt
 * - Background starfield
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";

/**
 * Star glow shader - creates realistic star corona effect
 */
const StarGlowShader = {
    vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
            vNormal = normalize(normalMatrix * normal);
            vPosition = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform vec3 glowColor;
        uniform float intensity;
        uniform float falloff;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
            float glow = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), falloff);
            vec3 color = glowColor * glow * intensity;
            gl_FragColor = vec4(color, glow);
        }
    `
};

/**
 * Planet class - individual orbiting body
 */
class Planet {
    constructor(config) {
        this.orbitRadius = config.orbitRadius || 10;
        this.orbitSpeed = config.orbitSpeed || 0.01;
        this.rotationSpeed = config.rotationSpeed || 0.02;
        this.size = config.size || 1;
        this.color = config.color || 0x4488ff;
        this.hasRings = config.hasRings || false;
        this.orbitAngle = Math.random() * Math.PI * 2;
        this.orbitTilt = config.orbitTilt || 0;
        
        this.group = new THREE.Group();
        this.createPlanet(config);
        
        if (this.hasRings) {
            this.createRings(config.ringColor || 0xaaaaaa);
        }
    }
    
    createPlanet(config) {
        // Planet geometry with detail
        const geometry = new THREE.IcosahedronGeometry(this.size, 3);
        
        // Create procedural texture-like material
        const material = new THREE.MeshStandardMaterial({
            color: this.color,
            roughness: config.roughness || 0.7,
            metalness: config.metalness || 0.1,
            emissive: config.emissive || 0x000000,
            emissiveIntensity: config.emissiveIntensity || 0
        });
        
        this.mesh = new THREE.Mesh(geometry, material);
        
        // Add atmosphere glow for some planets
        if (config.hasAtmosphere) {
            const atmosGeometry = new THREE.IcosahedronGeometry(this.size * 1.15, 3);
            const atmosMaterial = new THREE.MeshBasicMaterial({
                color: config.atmosphereColor || 0x88ccff,
                transparent: true,
                opacity: 0.2,
                side: THREE.BackSide
            });
            const atmosphere = new THREE.Mesh(atmosGeometry, atmosMaterial);
            this.mesh.add(atmosphere);
        }
        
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
            opacity: 0.6
        });
        
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        this.mesh.add(ring);
    }
    
    update(deltaTime) {
        // Orbit around center
        this.orbitAngle += this.orbitSpeed * deltaTime;
        
        this.group.position.x = Math.cos(this.orbitAngle) * this.orbitRadius;
        this.group.position.z = Math.sin(this.orbitAngle) * this.orbitRadius * Math.cos(this.orbitTilt);
        this.group.position.y = Math.sin(this.orbitAngle) * this.orbitRadius * Math.sin(this.orbitTilt);
        
        // Self rotation
        this.mesh.rotation.y += this.rotationSpeed * deltaTime;
    }
}

/**
 * Star class - central star with glow effect
 */
class Star {
    constructor(config) {
        this.group = new THREE.Group();
        this.size = config.size || 5;
        this.color = config.color || 0xffdd44;
        this.glowColor = config.glowColor || new THREE.Color(1, 0.8, 0.3);
        
        this.createStar();
        this.createGlow();
        this.createLight();
    }
    
    createStar() {
        // Core sphere
        const geometry = new THREE.IcosahedronGeometry(this.size, 4);
        const material = new THREE.MeshBasicMaterial({
            color: this.color
        });
        
        this.mesh = new THREE.Mesh(geometry, material);
        this.group.add(this.mesh);
    }
    
    createGlow() {
        // Inner glow layer
        const glowGeometry = new THREE.IcosahedronGeometry(this.size * 1.2, 4);
        const glowMaterial = new THREE.ShaderMaterial({
            uniforms: {
                glowColor: { value: this.glowColor },
                intensity: { value: 1.5 },
                falloff: { value: 2.0 }
            },
            vertexShader: StarGlowShader.vertexShader,
            fragmentShader: StarGlowShader.fragmentShader,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.FrontSide,
            depthWrite: false
        });
        
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.group.add(glow);
        
        // Outer corona
        const coronaGeometry = new THREE.IcosahedronGeometry(this.size * 2, 4);
        const coronaMaterial = new THREE.ShaderMaterial({
            uniforms: {
                glowColor: { value: this.glowColor.clone().multiplyScalar(0.5) },
                intensity: { value: 0.8 },
                falloff: { value: 3.0 }
            },
            vertexShader: StarGlowShader.vertexShader,
            fragmentShader: StarGlowShader.fragmentShader,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            depthWrite: false
        });
        
        const corona = new THREE.Mesh(coronaGeometry, coronaMaterial);
        this.group.add(corona);
    }
    
    createLight() {
        // Point light for illumination
        this.light = new THREE.PointLight(this.color, 2, 500);
        this.group.add(this.light);
    }
    
    update(deltaTime) {
        // Subtle pulsing effect
        const pulse = 1 + Math.sin(Date.now() * 0.001) * 0.05;
        this.mesh.scale.setScalar(pulse);
    }
}

/**
 * AsteroidBelt class - creates asteroid field
 */
class AsteroidBelt {
    constructor(config) {
        this.innerRadius = config.innerRadius || 30;
        this.outerRadius = config.outerRadius || 40;
        this.count = config.count || 500;
        this.color = config.color || 0x888888;
        
        this.group = new THREE.Group();
        this.asteroids = [];
        this.rotationSpeed = config.rotationSpeed || 0.001;
        
        this.createAsteroids();
    }
    
    createAsteroids() {
        // Use instanced mesh for performance
        const geometry = new THREE.IcosahedronGeometry(0.3, 0);
        const material = new THREE.MeshStandardMaterial({
            color: this.color,
            roughness: 0.9,
            metalness: 0.1
        });
        
        this.instancedMesh = new THREE.InstancedMesh(geometry, material, this.count);
        
        const dummy = new THREE.Object3D();
        
        for (let i = 0; i < this.count; i++) {
            // Random position in belt
            const angle = Math.random() * Math.PI * 2;
            const radius = this.innerRadius + Math.random() * (this.outerRadius - this.innerRadius);
            const height = (Math.random() - 0.5) * 5;
            
            dummy.position.set(
                Math.cos(angle) * radius,
                height,
                Math.sin(angle) * radius
            );
            
            // Random rotation
            dummy.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            
            // Random scale
            const scale = 0.3 + Math.random() * 1.5;
            dummy.scale.setScalar(scale);
            
            dummy.updateMatrix();
            this.instancedMesh.setMatrixAt(i, dummy.matrix);
            
            // Store asteroid data for animation
            this.asteroids.push({
                angle: angle,
                radius: radius,
                height: height,
                orbitSpeed: 0.0005 + Math.random() * 0.001,
                rotSpeed: (Math.random() - 0.5) * 0.02
            });
        }
        
        this.instancedMesh.instanceMatrix.needsUpdate = true;
        this.group.add(this.instancedMesh);
    }
    
    update(deltaTime) {
        const dummy = new THREE.Object3D();
        
        for (let i = 0; i < this.count; i++) {
            const asteroid = this.asteroids[i];
            
            // Update orbit
            asteroid.angle += asteroid.orbitSpeed * deltaTime;
            
            dummy.position.set(
                Math.cos(asteroid.angle) * asteroid.radius,
                asteroid.height,
                Math.sin(asteroid.angle) * asteroid.radius
            );
            
            dummy.rotation.x += asteroid.rotSpeed * deltaTime;
            dummy.rotation.y += asteroid.rotSpeed * deltaTime * 0.7;
            
            const scale = 0.3 + Math.random() * 0.1; // Keep original scale mostly
            dummy.scale.setScalar(scale);
            
            dummy.updateMatrix();
            this.instancedMesh.setMatrixAt(i, dummy.matrix);
        }
        
        this.instancedMesh.instanceMatrix.needsUpdate = true;
        
        // Slow rotation of entire belt
        this.group.rotation.y += this.rotationSpeed * deltaTime;
    }
}

/**
 * Starfield class - background stars
 */
class Starfield {
    constructor(config) {
        this.count = config.count || 5000;
        this.radius = config.radius || 500;
        
        this.group = new THREE.Group();
        this.createStars();
    }
    
    createStars() {
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const sizes = [];
        
        for (let i = 0; i < this.count; i++) {
            // Distribute on sphere surface
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            const x = this.radius * Math.sin(phi) * Math.cos(theta);
            const y = this.radius * Math.sin(phi) * Math.sin(theta);
            const z = this.radius * Math.cos(phi);
            
            positions.push(x, y, z);
            
            // Random star colors (white to blue to yellow)
            const colorChoice = Math.random();
            if (colorChoice < 0.6) {
                colors.push(1, 1, 1); // White
            } else if (colorChoice < 0.8) {
                colors.push(0.8, 0.9, 1); // Blue-white
            } else if (colorChoice < 0.9) {
                colors.push(1, 0.95, 0.8); // Yellow-white
            } else {
                colors.push(1, 0.7, 0.5); // Orange
            }
            
            sizes.push(0.5 + Math.random() * 1.5);
        }
        
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
        
        const material = new THREE.PointsMaterial({
            size: 1,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            sizeAttenuation: false
        });
        
        this.points = new THREE.Points(geometry, material);
        this.group.add(this.points);
    }
    
    update(deltaTime) {
        // Very slow rotation for parallax effect
        this.group.rotation.y += 0.00005 * deltaTime;
    }
}

/**
 * Main SolarSystem class
 */
export class SolarSystem {
    constructor(config) {
        this.name = config.name || 'Unknown System';
        this.position = config.position || new THREE.Vector3(0, 0, 0);
        this.visible = config.visible !== false;
        
        this.group = new THREE.Group();
        this.group.position.copy(this.position);
        
        this.star = null;
        this.planets = [];
        this.asteroidBelt = null;
        this.starfield = null;
        
        this.createSystem(config);
    }
    
    createSystem(config) {
        // Create central star
        this.star = new Star({
            size: config.starSize || 5,
            color: config.starColor || 0xffdd44,
            glowColor: config.starGlowColor || new THREE.Color(1, 0.8, 0.3)
        });
        this.group.add(this.star.group);
        
        // Create planets
        const planetConfigs = config.planets || this.getDefaultPlanets();
        planetConfigs.forEach(planetConfig => {
            const planet = new Planet(planetConfig);
            this.planets.push(planet);
            this.group.add(planet.group);
        });
        
        // Create asteroid belt
        if (config.asteroidBelt !== false) {
            this.asteroidBelt = new AsteroidBelt({
                innerRadius: config.asteroidInnerRadius || 35,
                outerRadius: config.asteroidOuterRadius || 45,
                count: config.asteroidCount || 400,
                color: config.asteroidColor || 0x666666
            });
            this.group.add(this.asteroidBelt.group);
        }
        
        // Create starfield
        this.starfield = new Starfield({
            count: 4000,
            radius: 600
        });
        this.group.add(this.starfield.group);
        
        // Ambient light
        const ambient = new THREE.AmbientLight(0x111122, 0.5);
        this.group.add(ambient);
        
        // Set visibility
        this.group.visible = this.visible;
    }
    
    getDefaultPlanets() {
        return [
            {
                orbitRadius: 12,
                orbitSpeed: 0.8,
                size: 0.8,
                color: 0xaa6644,
                roughness: 0.9,
                orbitTilt: 0.1
            },
            {
                orbitRadius: 18,
                orbitSpeed: 0.5,
                size: 1.5,
                color: 0x4488aa,
                hasAtmosphere: true,
                atmosphereColor: 0x88ccff,
                orbitTilt: 0.05
            },
            {
                orbitRadius: 25,
                orbitSpeed: 0.3,
                size: 2.2,
                color: 0xddaa66,
                hasRings: true,
                ringColor: 0xccbb99,
                orbitTilt: 0.15
            },
            {
                orbitRadius: 32,
                orbitSpeed: 0.2,
                size: 1.0,
                color: 0x88aa88,
                hasAtmosphere: true,
                atmosphereColor: 0x99ff99,
                orbitTilt: 0.08
            },
            {
                orbitRadius: 50,
                orbitSpeed: 0.1,
                size: 3.0,
                color: 0xcc9966,
                hasRings: true,
                ringColor: 0xaa9977,
                orbitTilt: 0.2
            },
            {
                orbitRadius: 65,
                orbitSpeed: 0.08,
                size: 1.2,
                color: 0x6688cc,
                orbitTilt: 0.12
            }
        ];
    }
    
    /**
     * Update all solar system objects
     */
    update(deltaTime) {
        if (!this.visible) return;
        
        if (this.star) {
            this.star.update(deltaTime);
        }
        
        this.planets.forEach(planet => planet.update(deltaTime));
        
        if (this.asteroidBelt) {
            this.asteroidBelt.update(deltaTime);
        }
        
        if (this.starfield) {
            this.starfield.update(deltaTime);
        }
    }
    
    /**
     * Set visibility of the solar system
     */
    setVisible(visible) {
        this.visible = visible;
        this.group.visible = visible;
    }
    
    /**
     * Get the star's world position
     */
    getStarPosition() {
        const pos = new THREE.Vector3();
        this.star.group.getWorldPosition(pos);
        return pos;
    }
    
    /**
     * Dispose of all resources
     */
    dispose() {
        // Dispose geometries and materials recursively
        this.group.traverse(child => {
            if (child.geometry) {
                child.geometry.dispose();
            }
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
 * Factory function to create Solar System A (departure) - With many planets
 */
export function createSolarSystemA() {
    return new SolarSystem({
        name: 'Alpha Centauri',
        position: new THREE.Vector3(0, 0, 0),
        visible: true,
        starSize: 6,
        starColor: 0xffdd44,
        starGlowColor: new THREE.Color(1, 0.8, 0.3),
        planets: [
            // Inner rocky planets
            {
                orbitRadius: 10,
                orbitSpeed: 1.2,
                size: 0.5,
                color: 0x888877, // Mercury-like
                roughness: 0.95,
                orbitTilt: 0.02
            },
            {
                orbitRadius: 14,
                orbitSpeed: 0.9,
                size: 0.9,
                color: 0xcc9966, // Venus-like
                hasAtmosphere: true,
                atmosphereColor: 0xffddaa,
                orbitTilt: 0.05
            },
            {
                orbitRadius: 18,
                orbitSpeed: 0.7,
                size: 1.0,
                color: 0x4488cc, // Earth-like
                hasAtmosphere: true,
                atmosphereColor: 0x88ccff,
                orbitTilt: 0.08
            },
            {
                orbitRadius: 22,
                orbitSpeed: 0.55,
                size: 0.6,
                color: 0xcc5533, // Mars-like
                roughness: 0.9,
                orbitTilt: 0.1
            },
            // Asteroid belt gap
            {
                orbitRadius: 32,
                orbitSpeed: 0.35,
                size: 2.8,
                color: 0xddaa66, // Jupiter-like
                hasAtmosphere: true,
                atmosphereColor: 0xffcc88,
                orbitTilt: 0.03
            },
            {
                orbitRadius: 42,
                orbitSpeed: 0.25,
                size: 2.4,
                color: 0xeeddaa, // Saturn-like
                hasRings: true,
                ringColor: 0xccbb99,
                orbitTilt: 0.15
            },
            {
                orbitRadius: 52,
                orbitSpeed: 0.18,
                size: 1.6,
                color: 0x88ccdd, // Uranus-like
                hasRings: true,
                ringColor: 0x99aabb,
                orbitTilt: 0.5 // Tilted on its side
            },
            {
                orbitRadius: 62,
                orbitSpeed: 0.12,
                size: 1.5,
                color: 0x4466cc, // Neptune-like
                hasAtmosphere: true,
                atmosphereColor: 0x6688ff,
                orbitTilt: 0.12
            },
            // Outer dwarf planets
            {
                orbitRadius: 75,
                orbitSpeed: 0.08,
                size: 0.4,
                color: 0xaabbcc,
                orbitTilt: 0.3
            },
            {
                orbitRadius: 85,
                orbitSpeed: 0.06,
                size: 0.35,
                color: 0x998877,
                orbitTilt: 0.4
            },
            // Exo-planet with rings
            {
                orbitRadius: 95,
                orbitSpeed: 0.04,
                size: 1.2,
                color: 0x775566,
                hasRings: true,
                ringColor: 0x886677,
                orbitTilt: 0.25
            }
        ],
        asteroidInnerRadius: 25,
        asteroidOuterRadius: 30,
        asteroidCount: 600
    });
}

/**
 * Factory function to create Solar System B (destination)
 */
export function createSolarSystemB() {
    return new SolarSystem({
        name: 'Proxima Centauri',
        position: new THREE.Vector3(0, 0, -1000), // Far away, only visible after wormhole
        visible: false,
        starSize: 4,
        starColor: 0xff8844,
        starGlowColor: new THREE.Color(1, 0.5, 0.2),
        planets: [
            {
                orbitRadius: 10,
                orbitSpeed: 1.0,
                size: 0.6,
                color: 0xaa5533,
                roughness: 0.95,
                orbitTilt: 0.05
            },
            {
                orbitRadius: 16,
                orbitSpeed: 0.6,
                size: 1.8,
                color: 0x5566aa,
                hasAtmosphere: true,
                atmosphereColor: 0x6688cc,
                orbitTilt: 0.1
            },
            {
                orbitRadius: 24,
                orbitSpeed: 0.4,
                size: 2.0,
                color: 0x996655,
                hasRings: true,
                ringColor: 0x887766,
                orbitTilt: 0.15
            },
            {
                orbitRadius: 34,
                orbitSpeed: 0.25,
                size: 1.4,
                color: 0x77aa99,
                hasAtmosphere: true,
                atmosphereColor: 0x88ccbb,
                orbitTilt: 0.08
            },
            {
                orbitRadius: 45,
                orbitSpeed: 0.18,
                size: 3.2,
                color: 0xaa8866,
                hasRings: true,
                ringColor: 0x998877,
                orbitTilt: 0.22
            },
            {
                orbitRadius: 58,
                orbitSpeed: 0.12,
                size: 1.0,
                color: 0x667788,
                orbitTilt: 0.18
            },
            {
                orbitRadius: 72,
                orbitSpeed: 0.08,
                size: 0.7,
                color: 0x889999,
                orbitTilt: 0.3
            }
        ],
        asteroidInnerRadius: 85,
        asteroidOuterRadius: 100,
        asteroidCount: 600,
        asteroidColor: 0x554444
    });
}
