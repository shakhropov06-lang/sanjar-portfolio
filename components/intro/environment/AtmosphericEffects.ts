import * as THREE from 'three';

export interface AtmosphericConfig {
  fogNear: number;    // default: 30
  fogFar: number;     // default: 100
  fogColor: number;   // default: 0x0a0a1a
  dustCount: number;  // default: 300
}

/**
 * AtmosphericEffects — night city atmosphere system:
 *  - Exponential fog with configurable density
 *  - Floating dust / light-ray particles
 *  - Subtle antenna rotation on objects named 'antenna*'
 *  - Depth-based color grading via fog color
 *  - Maintains 60 FPS by keeping particle counts low
 */
export class AtmosphericEffects {
  private scene: THREE.Scene;
  private fog: THREE.FogExp2;
  private dustSystem: THREE.Points;
  private dustPositions: Float32Array;
  private dustCount: number;
  private time: number = 0;
  private antennas: THREE.Object3D[] = [];

  constructor(scene: THREE.Scene, config: Partial<AtmosphericConfig> = {}) {
    this.scene = scene;
    const cfg = {
      fogNear: config.fogNear ?? 30,
      fogFar: config.fogFar ?? 100,
      fogColor: config.fogColor ?? 0x0a0a1a,
      dustCount: config.dustCount ?? 300,
    };

    this.dustCount = cfg.dustCount;

    // ── Exponential fog ──────────────────────────────────────────────────────
    // Use FogExp2 — density derived from near/far approximation
    const density = 2.0 / (cfg.fogFar - cfg.fogNear);
    this.fog = new THREE.FogExp2(cfg.fogColor, Math.max(0.008, density * 0.4));
    scene.fog = this.fog;

    // Ensure background matches fog color for depth illusion
    scene.background = new THREE.Color(cfg.fogColor);

    // ── Dust / light-ray particles ───────────────────────────────────────────
    const geo = new THREE.BufferGeometry();
    this.dustPositions = new Float32Array(this.dustCount * 3);

    for (let i = 0; i < this.dustCount; i++) {
      this.dustPositions[i * 3]     = (Math.random() - 0.5) * 120;
      this.dustPositions[i * 3 + 1] = Math.random() * 20 + 1;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x8899bb,
      size: 0.18,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.dustSystem = new THREE.Points(geo, mat);
    this.dustSystem.name = 'atmosphere-dust';
    scene.add(this.dustSystem);
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /**
   * Register objects in the scene to scan for antennas to animate.
   * Call once after city buildings are added.
   */
  public registerObjects(objects: THREE.Object3D[]): void {
    this.antennas = [];
    objects.forEach((obj) => {
      obj.traverse((child) => {
        if (child.name.toLowerCase().startsWith('antenna')) {
          this.antennas.push(child);
        }
      });
    });
  }

  /** Call every animation frame. */
  public update(deltaTime: number): void {
    this.time += deltaTime;

    // ── Animate dust particles ───────────────────────────────────────────────
    const pos = this.dustPositions;
    for (let i = 0; i < this.dustCount; i++) {
      const idx = i * 3;
      pos[idx]     += Math.sin(this.time * 0.3 + i * 0.1) * 0.008;
      pos[idx + 1] += Math.sin(this.time * 0.15 + i * 0.07) * 0.003;
      pos[idx + 2] += Math.cos(this.time * 0.25 + i * 0.09) * 0.006;

      // Wrap vertically
      if (pos[idx + 1] > 22) pos[idx + 1] = 1;
      if (pos[idx + 1] < 0.5) pos[idx + 1] = 20;
    }
    (this.dustSystem.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // ── Rotate antennas ──────────────────────────────────────────────────────
    for (const ant of this.antennas) {
      ant.rotation.y += deltaTime * 0.6;
    }

    // ── Subtle fog density pulse for atmosphere ──────────────────────────────
    const baseDensity = this.fog.density;
    this.fog.density = baseDensity + Math.sin(this.time * 0.05) * 0.0002;
  }

  /** Dispose fog and particles. */
  public dispose(): void {
    this.scene.fog = null;
    this.scene.remove(this.dustSystem);
    this.dustSystem.geometry.dispose();
    (this.dustSystem.material as THREE.Material).dispose();
  }
}
