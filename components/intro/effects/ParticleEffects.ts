import * as THREE from 'three';

export interface ParticleConfig {
  count: number;
  lifetime: number;
  speed: number;
  size: number;
  color: THREE.Color;
  opacity: number;
}

// ─── Particle data structure ───────────────────────────────────────────────
interface SmokeParticle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  lifetime: number;      // remaining life in seconds (< 0 = inactive)
  maxLifetime: number;   // total lifetime assigned at spawn
  opacity: number;
  scale: number;
}

// ─── TireSmokeSystem ────────────────────────────────────────────────────────
/**
 * Performance-optimised tire smoke using THREE.InstancedMesh.
 *
 * Usage:
 *   const smoke = new TireSmokeSystem(scene);
 *   // every animation frame:
 *   smoke.emit(carPosition, steeringAngle, carSpeed);
 *   smoke.update(deltaTime, windVelocity);
 *   // cleanup:
 *   smoke.dispose();
 */
export class TireSmokeSystem {
  // Pool size – each "slot" is one instanced particle
  private static readonly POOL_SIZE = 200;
  // Maximum particles emitted per rear wheel per emit() call
  private static readonly MAX_EMIT_PER_WHEEL = 6;
  // Lifetime range [min, max] seconds
  private static readonly LIFETIME_MIN = 1.0;
  private static readonly LIFETIME_MAX = 2.0;
  // Scale of each smoke puff (world units)
  private static readonly PARTICLE_BASE_SCALE = 0.25;

  private instancedMesh: THREE.InstancedMesh;
  private particles: SmokeParticle[];
  private scene: THREE.Scene;

  // Reusable scratch objects to avoid per-frame allocations
  private readonly _matrix = new THREE.Matrix4();
  private readonly _position = new THREE.Vector3();
  private readonly _quaternion = new THREE.Quaternion();
  private readonly _scale = new THREE.Vector3();
  private readonly _color = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.particles = this.createParticlePool();
    this.instancedMesh = this.createInstancedMesh();
    scene.add(this.instancedMesh);
  }

  // ── Private helpers ────────────────────────────────────────────────────

  private createParticlePool(): SmokeParticle[] {
    const pool: SmokeParticle[] = [];
    for (let i = 0; i < TireSmokeSystem.POOL_SIZE; i++) {
      pool.push({
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        lifetime: -1,
        maxLifetime: 1,
        opacity: 0,
        scale: TireSmokeSystem.PARTICLE_BASE_SCALE,
      });
    }
    return pool;
  }

  private createInstancedMesh(): THREE.InstancedMesh {
    // Simple sphere acts as a smoke puff; low segment count for performance
    const geometry = new THREE.SphereGeometry(1, 5, 4);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.85, 0.85, 0.85),
      transparent: true,
      opacity: 0,          // each instance overrides via instanceColor/matrix
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const mesh = new THREE.InstancedMesh(
      geometry,
      material,
      TireSmokeSystem.POOL_SIZE,
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;

    // Hide all instances initially (scale = 0)
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < TireSmokeSystem.POOL_SIZE; i++) {
      mesh.setMatrixAt(i, hidden);
    }
    mesh.instanceMatrix.needsUpdate = true;

    return mesh;
  }

  private getInactiveIndex(): number {
    for (let i = 0; i < TireSmokeSystem.POOL_SIZE; i++) {
      if (this.particles[i].lifetime < 0) return i;
    }
    return -1;
  }

  private spawnParticle(
    index: number,
    spawnPos: THREE.Vector3,
    carSpeed: number,
    steeringAngle: number,
  ): void {
    const p = this.particles[index];
    // Position with small random spread around the wheel
    p.position.set(
      spawnPos.x + (Math.random() - 0.5) * 0.35,
      spawnPos.y + Math.random() * 0.15,
      spawnPos.z + (Math.random() - 0.5) * 0.35,
    );

    // Velocity: lateral drift proportional to steering angle, gentle upward
    const lateralSpeed = Math.abs(steeringAngle) * 1.5;
    const lateralDir = Math.sign(steeringAngle) || 1;
    p.velocity.set(
      lateralDir * lateralSpeed * (0.5 + Math.random() * 0.5),
      0.6 + Math.random() * 0.8,    // upward drift
      (Math.random() - 0.5) * 0.4 * carSpeed,
    );

    const lifetime =
      TireSmokeSystem.LIFETIME_MIN +
      Math.random() * (TireSmokeSystem.LIFETIME_MAX - TireSmokeSystem.LIFETIME_MIN);
    p.lifetime = lifetime;
    p.maxLifetime = lifetime;
    p.opacity = 0.55 + Math.random() * 0.25; // initial opacity [0.55, 0.80]
    // Scale grows slightly as the puff expands
    p.scale = TireSmokeSystem.PARTICLE_BASE_SCALE * (0.8 + Math.random() * 0.4);
  }

  // ── Public API ─────────────────────────────────────────────────────────

  /**
   * Emit smoke from rear wheels.
   * Call every frame while the car is drifting.
   *
   * @param carPosition  World-space car centre
   * @param steeringAngle Radians; larger |value| → more smoke
   * @param carSpeed     Car speed (world units / second)
   */
  public emit(
    carPosition: THREE.Vector3,
    steeringAngle: number,
    carSpeed: number,
  ): void {
    // Smoke intensity scales with absolute steering angle (sharper drift → more smoke)
    const driftIntensity = Math.min(Math.abs(steeringAngle) / (Math.PI * 0.5), 1.0);
    const emitCount = Math.round(driftIntensity * TireSmokeSystem.MAX_EMIT_PER_WHEEL);
    if (emitCount === 0) return;

    // Rear-wheel positions (offset behind and to the sides of the car centre)
    const rearWheelOffset = 1.5;
    const sideOffset = 1.1;
    const wheelPositions: THREE.Vector3[] = [
      new THREE.Vector3(
        carPosition.x - sideOffset,
        carPosition.y + 0.15,
        carPosition.z - rearWheelOffset,
      ), // left rear
      new THREE.Vector3(
        carPosition.x + sideOffset,
        carPosition.y + 0.15,
        carPosition.z - rearWheelOffset,
      ), // right rear
    ];

    for (const wheelPos of wheelPositions) {
      for (let n = 0; n < emitCount; n++) {
        const idx = this.getInactiveIndex();
        if (idx === -1) break; // pool exhausted
        this.spawnParticle(idx, wheelPos, carSpeed, steeringAngle);
      }
    }
  }

  /**
   * Advance simulation and refresh GPU buffers.
   * Call every animation frame.
   *
   * @param deltaTime    Seconds since last frame
   * @param windVelocity Optional wind force applied to all active particles
   */
  public update(
    deltaTime: number,
    windVelocity?: THREE.Vector3,
  ): void {
    let dirty = false;

    for (let i = 0; i < TireSmokeSystem.POOL_SIZE; i++) {
      const p = this.particles[i];

      if (p.lifetime < 0) {
        // Ensure hidden
        this._matrix.makeScale(0, 0, 0);
        this.instancedMesh.setMatrixAt(i, this._matrix);
        continue;
      }

      // Age the particle
      p.lifetime -= deltaTime;

      if (p.lifetime <= 0) {
        // Particle expired – deactivate and hide
        p.lifetime = -1;
        this._matrix.makeScale(0, 0, 0);
        this.instancedMesh.setMatrixAt(i, this._matrix);
        dirty = true;
        continue;
      }

      // ── Physics ────────────────────────────────────────────────────
      // Apply wind
      if (windVelocity) {
        p.velocity.x += windVelocity.x * deltaTime * 0.4;
        p.velocity.y += windVelocity.y * deltaTime * 0.4;
        p.velocity.z += windVelocity.z * deltaTime * 0.4;
      }

      // Air resistance / drag
      p.velocity.x *= 1 - 0.55 * deltaTime;
      p.velocity.z *= 1 - 0.55 * deltaTime;
      p.velocity.y *= 1 - 0.35 * deltaTime; // less drag vertically so it rises

      // Move particle
      p.position.x += p.velocity.x * deltaTime;
      p.position.y += p.velocity.y * deltaTime;
      p.position.z += p.velocity.z * deltaTime;

      // ── Dissipation ────────────────────────────────────────────────
      const lifeRatio = p.lifetime / p.maxLifetime; // 1 → 0 as particle ages

      // Opacity fades out non-linearly (faster towards end)
      const currentOpacity = p.opacity * lifeRatio * lifeRatio;

      // Scale expands as smoke disperses, then shrinks at end of life
      const expandFactor = 1.0 + (1.0 - lifeRatio) * 2.5;
      const currentScale = p.scale * expandFactor * Math.max(lifeRatio, 0.05);

      // ── Write instance matrix ──────────────────────────────────────
      this._position.copy(p.position);
      this._quaternion.identity(); // no rotation for smoke puffs
      this._scale.setScalar(currentScale);
      this._matrix.compose(this._position, this._quaternion, this._scale);
      this.instancedMesh.setMatrixAt(i, this._matrix);

      // Encode opacity into instance color (r=g=b=grey, a via material transparency)
      // MeshBasicMaterial doesn't support per-instance opacity directly; we instead
      // modulate the brightness to simulate fading (white → dark grey).
      const brightness = 0.6 + currentOpacity * 0.4;
      this._color.setRGB(brightness, brightness, brightness);
      this.instancedMesh.setColorAt(i, this._color);

      dirty = true;
    }

    if (dirty) {
      this.instancedMesh.instanceMatrix.needsUpdate = true;
      if (this.instancedMesh.instanceColor) {
        this.instancedMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  /**
   * Remove from scene and free GPU resources.
   */
  public dispose(): void {
    this.scene.remove(this.instancedMesh);
    this.instancedMesh.geometry.dispose();
    if (Array.isArray(this.instancedMesh.material)) {
      this.instancedMesh.material.forEach(m => m.dispose());
    } else {
      (this.instancedMesh.material as THREE.Material).dispose();
    }
  }
}

// ─── Legacy TireSmokeEffect (kept for backwards compatibility) ─────────────
export class TireSmokeEffect {
  private particles!: THREE.Points;
  private geometry!: THREE.BufferGeometry;
  private material!: THREE.PointsMaterial;
  private particleCount: number;
  private positions!: Float32Array;
  private velocities!: Float32Array;
  private lifetimes!: Float32Array;
  private maxLifetime: number;
  private isActive: boolean = false;

  constructor(config: Partial<ParticleConfig> = {}) {
    this.particleCount = config.count || 50;
    this.maxLifetime = config.lifetime || 2.0;

    this.initializeParticles(config);
  }

  private initializeParticles(config: Partial<ParticleConfig>): void {
    // Geometry for particles
    this.geometry = new THREE.BufferGeometry();
    
    // Particle arrays
    this.positions = new Float32Array(this.particleCount * 3);
    this.velocities = new Float32Array(this.particleCount * 3);
    this.lifetimes = new Float32Array(this.particleCount);
    
    // Initialize all particles as inactive
    for (let i = 0; i < this.particleCount; i++) {
      this.lifetimes[i] = -1; // Inactive
    }
    
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    
    // Material for smoke particles
    this.material = new THREE.PointsMaterial({
      color: config.color || new THREE.Color(0.8, 0.8, 0.8),
      size: config.size || 0.3,
      transparent: true,
      opacity: config.opacity || 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.particles = new THREE.Points(this.geometry, this.material);
  }

  public startEmission(carPosition: THREE.Vector3, carVelocity: THREE.Vector3): void {
    this.isActive = true;
    
    // Emit particles from rear wheels
    const emissionPositions = [
      new THREE.Vector3(carPosition.x - 1.2, carPosition.y + 0.2, carPosition.z - 1.5), // Left wheel
      new THREE.Vector3(carPosition.x + 1.2, carPosition.y + 0.2, carPosition.z - 1.5)  // Right wheel
    ];

    emissionPositions.forEach(emitPos => {
      const particleIndex = this.getInactiveParticleIndex();
      if (particleIndex !== -1) {
        this.emitParticle(particleIndex, emitPos, carVelocity);
      }
    });
  }

  public stopEmission(): void {
    this.isActive = false;
  }

  public update(deltaTime: number): void {
    let needsUpdate = false;

    for (let i = 0; i < this.particleCount; i++) {
      if (this.lifetimes[i] > 0) {
        // Update particle lifetime
        this.lifetimes[i] -= deltaTime;
        
        if (this.lifetimes[i] <= 0) {
          // Particle died
          this.lifetimes[i] = -1;
          needsUpdate = true;
          continue;
        }

        // Update particle position
        const baseIndex = i * 3;
        this.positions[baseIndex] += this.velocities[baseIndex] * deltaTime;
        this.positions[baseIndex + 1] += this.velocities[baseIndex + 1] * deltaTime;
        this.positions[baseIndex + 2] += this.velocities[baseIndex + 2] * deltaTime;
        
        // Apply drag and gravity
        this.velocities[baseIndex] *= 0.98; // Air resistance
        this.velocities[baseIndex + 1] += 0.5 * deltaTime; // Gravity (upward smoke)
        this.velocities[baseIndex + 2] *= 0.98;
        
        needsUpdate = true;
      }
    }

    if (needsUpdate) {
      this.geometry.attributes.position.needsUpdate = true;
    }
  }

  private getInactiveParticleIndex(): number {
    for (let i = 0; i < this.particleCount; i++) {
      if (this.lifetimes[i] <= 0) {
        return i;
      }
    }
    return -1; // No inactive particles
  }

  private emitParticle(index: number, position: THREE.Vector3, carVelocity: THREE.Vector3): void {
    const baseIndex = index * 3;
    
    // Set particle position
    this.positions[baseIndex] = position.x + (Math.random() - 0.5) * 0.4;
    this.positions[baseIndex + 1] = position.y + Math.random() * 0.2;
    this.positions[baseIndex + 2] = position.z + (Math.random() - 0.5) * 0.4;
    
    // Set initial velocity (inherit some car velocity + random spread)
    this.velocities[baseIndex] = carVelocity.x * 0.3 + (Math.random() - 0.5) * 2;
    this.velocities[baseIndex + 1] = Math.random() * 2 + 1; // Upward
    this.velocities[baseIndex + 2] = carVelocity.z * 0.3 + (Math.random() - 0.5) * 2;
    
    // Set lifetime
    this.lifetimes[index] = this.maxLifetime * (0.5 + Math.random() * 0.5);
  }

  public getObject(): THREE.Points {
    return this.particles;
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

export class AtmosphericEffects {
  private fogParticles!: THREE.Points;
  private dustParticles!: THREE.Points;
  private particleCount: number = 200;
  
  constructor() {
    this.createFogEffect();
    this.createDustEffect();
  }

  private createFogEffect(): void {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.particleCount * 3);
    
    // Distribute fog particles around the scene
    for (let i = 0; i < this.particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 120; // x
      positions[i * 3 + 1] = Math.random() * 8 + 2;   // y (above ground)
      positions[i * 3 + 2] = (Math.random() - 0.5) * 120; // z
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const material = new THREE.PointsMaterial({
      color: 0x666699,
      size: 2.0,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.fogParticles = new THREE.Points(geometry, material);
  }

  private createDustEffect(): void {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(50 * 3); // Fewer dust particles
    
    for (let i = 0; i < 50; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = Math.random() * 15 + 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.5,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending
    });

    this.dustParticles = new THREE.Points(geometry, material);
  }

  public update(time: number): void {
    // Gentle movement for atmospheric particles
    if (this.fogParticles.geometry.attributes.position) {
      const positions = this.fogParticles.geometry.attributes.position.array as Float32Array;
      
      for (let i = 0; i < positions.length; i += 3) {
        // Gentle drift
        positions[i] += Math.sin(time * 0.001 + i) * 0.01;     // x
        positions[i + 1] += Math.sin(time * 0.002 + i) * 0.005; // y
        positions[i + 2] += Math.cos(time * 0.0015 + i) * 0.008; // z
        
        // Wrap around boundaries
        if (positions[i] > 60) positions[i] = -60;
        if (positions[i] < -60) positions[i] = 60;
        if (positions[i + 2] > 60) positions[i + 2] = -60;
        if (positions[i + 2] < -60) positions[i + 2] = 60;
      }
      
      this.fogParticles.geometry.attributes.position.needsUpdate = true;
    }

    // Animate dust particles
    if (this.dustParticles.geometry.attributes.position) {
      const positions = this.dustParticles.geometry.attributes.position.array as Float32Array;
      
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] += Math.sin(time * 0.003 + i) * 0.01; // Gentle vertical float
      }
      
      this.dustParticles.geometry.attributes.position.needsUpdate = true;
    }
  }

  public getFogParticles(): THREE.Points {
    return this.fogParticles;
  }

  public getDustParticles(): THREE.Points {
    return this.dustParticles;
  }

  public dispose(): void {
    this.fogParticles.geometry.dispose();
    (this.fogParticles.material as THREE.Material).dispose();
    this.dustParticles.geometry.dispose();
    (this.dustParticles.material as THREE.Material).dispose();
  }
}

export class ParticleEffectsManager {
  /** High-performance instanced tire smoke system */
  private tireSmokeSystem: TireSmokeSystem;
  /** Legacy effect kept for compatibility (not added to scene by default) */
  private tireSmokeEffect: TireSmokeEffect;
  private atmosphericEffects: AtmosphericEffects;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    // TireSmokeSystem manages its own scene attachment
    this.tireSmokeSystem = new TireSmokeSystem(scene);
    // Legacy effect (not attached to scene – call getObject() manually if needed)
    this.tireSmokeEffect = new TireSmokeEffect();
    this.atmosphericEffects = new AtmosphericEffects();

    scene.add(this.atmosphericEffects.getFogParticles());
    scene.add(this.atmosphericEffects.getDustParticles());
  }

  /**
   * Drive tire smoke emission.
   *
   * @param carPosition   World-space car position
   * @param steeringAngle Radians; larger |value| → sharper drift → more smoke
   * @param carSpeed      Speed in world units / second
   * @param isDrifting    Whether to emit smoke this frame
   * @param windVelocity  Optional wind to apply during update (passed through)
   */
  public updateTireSmoke(
    carPosition: THREE.Vector3,
    steeringAngle: number,
    carSpeed: number,
    isDrifting: boolean,
    windVelocity?: THREE.Vector3,
  ): void {
    if (isDrifting) {
      this.tireSmokeSystem.emit(carPosition, steeringAngle, carSpeed);
    }
    this.tireSmokeSystem.update(0, windVelocity); // deltaTime applied in update()
  }

  public update(deltaTime: number, elapsedTime: number, windVelocity?: THREE.Vector3): void {
    this.tireSmokeSystem.update(deltaTime, windVelocity);
    this.atmosphericEffects.update(elapsedTime);
  }

  /** Access the instanced smoke system directly if needed */
  public getTireSmokeSystem(): TireSmokeSystem {
    return this.tireSmokeSystem;
  }

  public dispose(): void {
    this.tireSmokeSystem.dispose();
    this.tireSmokeEffect.dispose();
    this.atmosphericEffects.dispose();
  }
}