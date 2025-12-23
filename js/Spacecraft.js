/**
 * Spacecraft.js
 * Player-controlled spacecraft with:
 * - Low-poly 3D model with emissive engine glow
 * - WASD/Arrow key controls
 * - Forward/backward thrust, strafe, pitch/yaw
 * - Auto-alignment in wormhole
 * - Velocity-based effects
 */

import * as THREE from "https://cdn.skypack.dev/three@0.133.1";

/**
 * Engine glow shader
 */
const EngineGlowShader = {
    uniforms: {
        glowColor: { value: new THREE.Color(0x00aaff) },
        intensity: { value: 1.0 },
        time: { value: 0 }
    },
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
        uniform float time;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
            float glow = pow(0.8 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
            float pulse = 0.8 + 0.2 * sin(time * 10.0);
            vec3 color = glowColor * glow * intensity * pulse;
            gl_FragColor = vec4(color, glow * intensity);
        }
    `
};

export class Spacecraft {
    constructor(config = {}) {
        this.group = new THREE.Group();
        
        // Position and movement
        this.position = config.position || new THREE.Vector3(0, 0, 80);
        this.velocity = new THREE.Vector3();
        this.acceleration = new THREE.Vector3();
        this.rotation = new THREE.Euler();
        this.quaternion = new THREE.Quaternion();
        
        // Movement parameters
        this.baseMaxSpeed = config.maxSpeed || 50;
        this.maxSpeed = this.baseMaxSpeed;
        this.baseThrustPower = config.thrustPower || 30;
        this.thrustPower = this.baseThrustPower;
        this.strafeSpeed = config.strafeSpeed || 20;
        this.pitchSpeed = config.pitchSpeed || 1.5;
        this.yawSpeed = config.yawSpeed || 1.5;
        this.rollSpeed = config.rollSpeed || 1.0;
        this.drag = config.drag || 0.98;
        this.rotationDrag = config.rotationDrag || 0.95;
        
        // Wormhole speed multiplier
        this.wormholeSpeedMultiplier = 1.0;
        this.targetSpeedMultiplier = 1.0;
        
        // Control state
        this.controls = {
            forward: false,
            backward: false,
            left: false,
            right: false,
            up: false,
            down: false,
            rollLeft: false,
            rollRight: false
        };
        
        // Angular velocity for smooth rotation
        this.angularVelocity = new THREE.Vector3();
        
        // State flags
        this.isInWormhole = false;
        this.wormholeProgress = 0;
        this.autoAlign = false;
        this.targetQuaternion = new THREE.Quaternion();
        
        // Engine state
        this.enginePower = 0;
        this.time = 0;
        
        // Components
        this.hull = null;
        this.engines = [];
        this.engineGlows = [];
        this.cockpitLight = null;
        
        // Camera offset for third-person view
        this.cameraOffset = new THREE.Vector3(0, 3, 15);
        this.cameraLookOffset = new THREE.Vector3(0, 0, -20);
        
        // Create the spacecraft
        this.createModel();
        this.setupControls();
        
        // Initial position
        this.group.position.copy(this.position);
    }
    
    /**
     * Create the low-poly spacecraft model
     */
    createModel() {
        // Main hull - sleek arrow shape
        const hullShape = new THREE.Shape();
        hullShape.moveTo(0, 2);
        hullShape.lineTo(0.8, 0.5);
        hullShape.lineTo(0.6, -1.5);
        hullShape.lineTo(0, -2);
        hullShape.lineTo(-0.6, -1.5);
        hullShape.lineTo(-0.8, 0.5);
        hullShape.lineTo(0, 2);
        
        const extrudeSettings = {
            depth: 4,
            bevelEnabled: true,
            bevelThickness: 0.2,
            bevelSize: 0.1,
            bevelSegments: 2
        };
        
        const hullGeometry = new THREE.ExtrudeGeometry(hullShape, extrudeSettings);
        hullGeometry.rotateX(Math.PI / 2);
        hullGeometry.translate(0, 0, 2);
        
        const hullMaterial = new THREE.MeshStandardMaterial({
            color: 0xeeeeee, // White hull for visibility
            metalness: 0.7,
            roughness: 0.2,
            emissive: 0x333344,
            emissiveIntensity: 0.3
        });
        
        this.hull = new THREE.Mesh(hullGeometry, hullMaterial);
        this.group.add(this.hull);
        
        // Cockpit
        const cockpitGeometry = new THREE.SphereGeometry(0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        const cockpitMaterial = new THREE.MeshStandardMaterial({
            color: 0x88ccff,
            metalness: 0.9,
            roughness: 0.1,
            transparent: true,
            opacity: 0.7,
            emissive: 0x4488aa,
            emissiveIntensity: 0.3
        });
        
        const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
        cockpit.position.set(0, 0.5, 2.5);
        cockpit.scale.set(1, 0.6, 1.5);
        this.group.add(cockpit);
        
        // Cockpit interior light
        this.cockpitLight = new THREE.PointLight(0x88ccff, 0.5, 5);
        this.cockpitLight.position.set(0, 0.3, 2);
        this.group.add(this.cockpitLight);
        
        // Wings - lighter color for visibility
        const wingGeometry = new THREE.BoxGeometry(4, 0.1, 1.5);
        const wingMaterial = new THREE.MeshStandardMaterial({
            color: 0xccccdd, // Light gray wings
            metalness: 0.6,
            roughness: 0.3,
            emissive: 0x222233,
            emissiveIntensity: 0.2
        });
        
        // Left wing
        const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
        leftWing.position.set(-1.5, 0, -0.5);
        leftWing.rotation.z = -0.1;
        this.group.add(leftWing);
        
        // Right wing
        const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
        rightWing.position.set(1.5, 0, -0.5);
        rightWing.rotation.z = 0.1;
        this.group.add(rightWing);
        
        // Wing tips with lights
        const wingTipGeometry = new THREE.SphereGeometry(0.15, 8, 8);
        const leftTipMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const rightTipMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        
        const leftTip = new THREE.Mesh(wingTipGeometry, leftTipMaterial);
        leftTip.position.set(-3.5, 0, -0.5);
        this.group.add(leftTip);
        
        const rightTip = new THREE.Mesh(wingTipGeometry, rightTipMaterial);
        rightTip.position.set(3.5, 0, -0.5);
        this.group.add(rightTip);
        
        // Navigation lights
        const leftNavLight = new THREE.PointLight(0xff0000, 0.5, 3);
        leftNavLight.position.copy(leftTip.position);
        this.group.add(leftNavLight);
        
        const rightNavLight = new THREE.PointLight(0x00ff00, 0.5, 3);
        rightNavLight.position.copy(rightTip.position);
        this.group.add(rightNavLight);
        
        // Create engines
        this.createEngines();
        
        // Add spotlight to illuminate spacecraft (makes it visible in dark space)
        const spotLight = new THREE.SpotLight(0xffffff, 1.5, 30, Math.PI / 4, 0.5);
        spotLight.position.set(0, 10, 5);
        spotLight.target = this.hull;
        this.group.add(spotLight);
        this.group.add(spotLight.target);
        
        // Add ambient illumination sphere around ship
        const ambientSphere = new THREE.PointLight(0x88aacc, 0.8, 20);
        ambientSphere.position.set(0, 2, 0);
        this.group.add(ambientSphere);
        
        // Scale the entire spacecraft
        this.group.scale.setScalar(0.5);
    }
    
    /**
     * Create engine thruster effects
     */
    createEngines() {
        const enginePositions = [
            new THREE.Vector3(-0.4, -0.2, -2),
            new THREE.Vector3(0.4, -0.2, -2)
        ];
        
        enginePositions.forEach((pos, index) => {
            // Engine housing
            const housingGeometry = new THREE.CylinderGeometry(0.25, 0.35, 0.5, 12);
            housingGeometry.rotateX(Math.PI / 2);
            
            const housingMaterial = new THREE.MeshStandardMaterial({
                color: 0x222233,
                metalness: 0.9,
                roughness: 0.2
            });
            
            const housing = new THREE.Mesh(housingGeometry, housingMaterial);
            housing.position.copy(pos);
            this.group.add(housing);
            
            // Engine glow cone
            const glowGeometry = new THREE.ConeGeometry(0.3, 2, 12, 1, true);
            glowGeometry.rotateX(-Math.PI / 2);
            glowGeometry.translate(0, 0, -1.2);
            
            const glowMaterial = new THREE.ShaderMaterial({
                uniforms: THREE.UniformsUtils.clone(EngineGlowShader.uniforms),
                vertexShader: EngineGlowShader.vertexShader,
                fragmentShader: EngineGlowShader.fragmentShader,
                transparent: true,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            
            const glow = new THREE.Mesh(glowGeometry, glowMaterial);
            glow.position.copy(pos);
            this.group.add(glow);
            this.engineGlows.push(glow);
            
            // Engine point light
            const engineLight = new THREE.PointLight(0x00aaff, 1, 10);
            engineLight.position.copy(pos);
            engineLight.position.z -= 1;
            this.group.add(engineLight);
            this.engines.push(engineLight);
        });
    }
    
    /**
     * Setup keyboard controls
     */
    setupControls() {
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
        document.addEventListener('keyup', (e) => this.onKeyUp(e));
    }
    
    onKeyDown(event) {
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.controls.forward = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.controls.backward = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.controls.left = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.controls.right = true;
                break;
            case 'Space':
                this.controls.up = true;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.controls.down = true;
                break;
            case 'KeyQ':
                this.controls.rollLeft = true;
                break;
            case 'KeyE':
                this.controls.rollRight = true;
                break;
        }
    }
    
    onKeyUp(event) {
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.controls.forward = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.controls.backward = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.controls.left = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.controls.right = false;
                break;
            case 'Space':
                this.controls.up = false;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.controls.down = false;
                break;
            case 'KeyQ':
                this.controls.rollLeft = false;
                break;
            case 'KeyE':
                this.controls.rollRight = false;
                break;
        }
    }
    
    /**
     * Update spacecraft physics and movement
     * @param {number} deltaTime
     */
    update(deltaTime) {
        this.time += deltaTime;
        
        // Update speed multiplier for smooth transitions
        this.updateSpeedMultiplier(deltaTime);
        
        if (!this.autoAlign) {
            // Process control inputs
            this.processControls(deltaTime);
        } else {
            // Auto-alignment in wormhole
            this.processWormholeMovement(deltaTime);
        }
        
        // Apply physics
        this.applyPhysics(deltaTime);
        
        // Update visual effects
        this.updateEffects(deltaTime);
        
        // Sync group position and rotation
        this.group.position.copy(this.position);
        this.group.quaternion.copy(this.quaternion);
    }
    
    /**
     * Process player control inputs
     */
    processControls(deltaTime) {
        // Calculate forward direction from current rotation
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(this.quaternion);
        
        const right = new THREE.Vector3(1, 0, 0);
        right.applyQuaternion(this.quaternion);
        
        const up = new THREE.Vector3(0, 1, 0);
        up.applyQuaternion(this.quaternion);
        
        // Thrust
        this.enginePower = 0;
        if (this.controls.forward) {
            this.acceleration.addScaledVector(forward, this.thrustPower * deltaTime);
            this.enginePower = 1;
        }
        if (this.controls.backward) {
            this.acceleration.addScaledVector(forward, -this.thrustPower * 0.5 * deltaTime);
            this.enginePower = 0.3;
        }
        
        // Strafe
        if (this.controls.left) {
            this.acceleration.addScaledVector(right, -this.strafeSpeed * deltaTime);
        }
        if (this.controls.right) {
            this.acceleration.addScaledVector(right, this.strafeSpeed * deltaTime);
        }
        
        // Vertical
        if (this.controls.up) {
            this.acceleration.addScaledVector(up, this.strafeSpeed * deltaTime);
        }
        if (this.controls.down) {
            this.acceleration.addScaledVector(up, -this.strafeSpeed * deltaTime);
        }
        
        // Rotation (pitch and yaw based on movement keys)
        // Pitch (nose up/down) - W/S also pitch slightly
        if (this.controls.forward) {
            this.angularVelocity.x -= this.pitchSpeed * 0.3 * deltaTime;
        }
        if (this.controls.backward) {
            this.angularVelocity.x += this.pitchSpeed * 0.3 * deltaTime;
        }
        
        // Yaw (turn left/right) - A/D also yaw
        if (this.controls.left) {
            this.angularVelocity.y += this.yawSpeed * deltaTime;
        }
        if (this.controls.right) {
            this.angularVelocity.y -= this.yawSpeed * deltaTime;
        }
        
        // Roll
        if (this.controls.rollLeft) {
            this.angularVelocity.z += this.rollSpeed * deltaTime;
        }
        if (this.controls.rollRight) {
            this.angularVelocity.z -= this.rollSpeed * deltaTime;
        }
    }
    
    /**
     * Process movement when in wormhole (auto-aligned to spline)
     */
    processWormholeMovement(deltaTime) {
        // Smooth alignment to target quaternion
        this.quaternion.slerp(this.targetQuaternion, deltaTime * 3);
        
        // Still allow some control input for minor adjustments
        const right = new THREE.Vector3(1, 0, 0);
        right.applyQuaternion(this.quaternion);
        
        const up = new THREE.Vector3(0, 1, 0);
        up.applyQuaternion(this.quaternion);
        
        // Limited strafe in wormhole
        if (this.controls.left) {
            this.acceleration.addScaledVector(right, -this.strafeSpeed * 0.3 * deltaTime);
        }
        if (this.controls.right) {
            this.acceleration.addScaledVector(right, this.strafeSpeed * 0.3 * deltaTime);
        }
        
        // Auto-thrust through wormhole
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(this.quaternion);
        this.acceleration.addScaledVector(forward, this.thrustPower * 1.5 * deltaTime);
        this.enginePower = 1.5;
    }
    
    /**
     * Apply physics (velocity, drag, position updates)
     */
    applyPhysics(deltaTime) {
        // Apply acceleration to velocity
        this.velocity.add(this.acceleration);
        
        // Clamp velocity to max speed
        const speed = this.velocity.length();
        if (speed > this.maxSpeed) {
            this.velocity.multiplyScalar(this.maxSpeed / speed);
        }
        
        // Apply drag
        this.velocity.multiplyScalar(this.drag);
        this.angularVelocity.multiplyScalar(this.rotationDrag);
        
        // Update position
        this.position.addScaledVector(this.velocity, deltaTime);
        
        // Apply angular velocity to quaternion
        const angularDelta = new THREE.Quaternion();
        const axis = this.angularVelocity.clone().normalize();
        const angle = this.angularVelocity.length() * deltaTime;
        
        if (angle > 0.0001) {
            angularDelta.setFromAxisAngle(axis, angle);
            this.quaternion.multiply(angularDelta);
            this.quaternion.normalize();
        }
        
        // Reset acceleration
        this.acceleration.set(0, 0, 0);
    }
    
    /**
     * Update visual effects (engine glow, lights)
     */
    updateEffects(deltaTime) {
        // Update engine glows
        this.engineGlows.forEach(glow => {
            if (glow.material.uniforms) {
                glow.material.uniforms.time.value = this.time;
                glow.material.uniforms.intensity.value = 0.3 + this.enginePower * 0.7;
            }
            
            // Scale glow based on engine power
            const scale = 0.5 + this.enginePower * 0.5;
            glow.scale.set(scale, scale, scale * (1 + this.enginePower));
        });
        
        // Update engine lights
        this.engines.forEach(light => {
            light.intensity = 0.5 + this.enginePower * 1.5;
        });
        
        // Cockpit light flicker
        if (this.cockpitLight) {
            this.cockpitLight.intensity = 0.4 + Math.sin(this.time * 5) * 0.1;
        }
    }
    
    /**
     * Get the current velocity magnitude
     */
    getSpeed() {
        return this.velocity.length();
    }
    
    /**
     * Get normalized velocity (0-1)
     */
    getNormalizedSpeed() {
        return Math.min(1, this.velocity.length() / this.maxSpeed);
    }
    
    /**
     * Get camera position for third-person view
     */
    getCameraPosition() {
        const offset = this.cameraOffset.clone();
        offset.applyQuaternion(this.quaternion);
        return this.position.clone().add(offset);
    }
    
    /**
     * Get camera look-at target
     */
    getCameraTarget() {
        const lookOffset = this.cameraLookOffset.clone();
        lookOffset.applyQuaternion(this.quaternion);
        return this.position.clone().add(lookOffset);
    }
    
    /**
     * Set auto-align mode for wormhole travel
     * @param {boolean} enabled
     * @param {THREE.Vector3} direction - Target direction to align to
     */
    setAutoAlign(enabled, direction = null) {
        this.autoAlign = enabled;
        
        if (enabled && direction) {
            // Calculate target quaternion from direction
            const lookMatrix = new THREE.Matrix4();
            const up = new THREE.Vector3(0, 1, 0);
            lookMatrix.lookAt(new THREE.Vector3(), direction.negate(), up);
            this.targetQuaternion.setFromRotationMatrix(lookMatrix);
        }
    }
    
    /**
     * Set position directly (for teleporting)
     */
    setPosition(position) {
        this.position.copy(position);
        this.group.position.copy(position);
    }
    
    /**
     * Set rotation directly
     */
    setRotation(quaternion) {
        this.quaternion.copy(quaternion);
        this.group.quaternion.copy(quaternion);
    }
    
    /**
     * Reset velocity
     */
    resetVelocity() {
        this.velocity.set(0, 0, 0);
        this.angularVelocity.set(0, 0, 0);
    }
    
    /**
     * Get world position
     */
    getPosition() {
        return this.position.clone();
    }
    
    /**
     * Get forward direction
     */
    getForward() {
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(this.quaternion);
        return forward;
    }
    
    /**
     * Check if any control is active
     */
    hasControlInput() {
        return Object.values(this.controls).some(v => v);
    }
    
    /**
     * Set wormhole speed boost
     * @param {number} multiplier - Speed multiplier (1.0 = normal, 3.0 = 3x speed)
     */
    setWormholeSpeedBoost(multiplier) {
        this.targetSpeedMultiplier = multiplier;
    }
    
    /**
     * Update speed multiplier smoothly
     */
    updateSpeedMultiplier(deltaTime) {
        // Smoothly interpolate to target
        const lerpSpeed = 2.0;
        this.wormholeSpeedMultiplier += (this.targetSpeedMultiplier - this.wormholeSpeedMultiplier) * lerpSpeed * deltaTime;
        
        // Apply multiplier to speed limits
        this.maxSpeed = this.baseMaxSpeed * this.wormholeSpeedMultiplier;
        this.thrustPower = this.baseThrustPower * this.wormholeSpeedMultiplier;
    }
    
    /**
     * Get current speed multiplier
     */
    getSpeedMultiplier() {
        return this.wormholeSpeedMultiplier;
    }
    
    /**
     * Dispose resources
     */
    dispose() {
        document.removeEventListener('keydown', this.onKeyDown);
        document.removeEventListener('keyup', this.onKeyUp);
        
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
