import * as THREE from 'three';

export interface WindowLightConfig {
  maxLights: number;           // Max active PointLights (default: 50)
  warmColor: THREE.Color;      // ~2700K warm yellow
  coolColor: THREE.Color;      // ~5500K cool white-blue
  flickerSpeed: number;        // 0-1, how fast flicker happens
  flickerIntensity: number;    // Max flicker delta
}

interface WindowEntry {
  mesh: THREE.Mesh;
  light?: THREE.PointLight;
  baseIntensity: number;
  flickerOffset: number;
  isWarm: boolean;
}

/**
 * WindowLighting — attaches PointLights to building window meshes and
 * animates them with subtle flickering for a realistic night city atmosphere.
 *
 * - Scans building groups for meshes named "window-*"
 * - Caps PointLight count at 50 for GPU performance
 * - Warm windows: 2700K (~0xffb347), Cool windows: 5500K (~0xe8f4ff)
 * - update(deltaTime) applies per-window flicker
 */
export class WindowLighting {
  private scene: THREE.Scene;
  private windows: WindowEntry[] = [];
  private config: WindowLightConfig;
  private time: number = 0;

  constructor(
    scene: THREE.Scene,
    buildings: THREE.Group[],
    config: Partial<WindowLightConfig> = {}
  ) {
    this.scene = scene;
    this.config = {
      maxLights: config.maxLights ?? 50,
      warmColor: config.warmColor ?? new THREE.Color(0xffb347),
      coolColor: config.coolColor ?? new THREE.Color(0xe8f4ff),
      flickerSpeed: config.flickerSpeed ?? 0.8,
      flickerIntensity: config.flickerIntensity ?? 0.15,
    };

    this.scanBuildings(buildings);
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /** Call every animation frame to animate window flicker. */
  public update(deltaTime: number): void {
    this.time += deltaTime;

    for (const entry of this.windows) {
      if (!entry.light) continue;

      // Sine-based flicker with per-window phase offset
      const flicker =
        Math.sin(this.time * this.config.flickerSpeed * 10 + entry.flickerOffset) *
        this.config.flickerIntensity * 0.5 +
        // High-freq noise component
        Math.sin(this.time * 37.3 + entry.flickerOffset * 2.7) *
        this.config.flickerIntensity * 0.1;

      entry.light.intensity = Math.max(0.05, entry.baseIntensity + flicker);
    }
  }

  /** Remove all lights and free GPU resources. */
  public dispose(): void {
    for (const entry of this.windows) {
      if (entry.light) {
        this.scene.remove(entry.light);
        entry.light.dispose();
      }
    }
    this.windows = [];
  }

  /** Number of windows currently tracked. */
  public get windowCount(): number {
    return this.windows.length;
  }

  /** Number of active PointLights created. */
  public get activeLightCount(): number {
    return this.windows.filter((w) => w.light !== undefined).length;
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private scanBuildings(buildings: THREE.Group[]): void {
    let lightsBudget = this.config.maxLights;

    for (const building of buildings) {
      building.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        if (!child.name.toLowerCase().includes('window')) return;

        const isWarm = Math.random() > 0.35;
        const baseIntensity = 0.4 + Math.random() * 0.4;

        const entry: WindowEntry = {
          mesh: child,
          baseIntensity,
          flickerOffset: Math.random() * Math.PI * 2,
          isWarm,
        };

        // Attach a PointLight if under budget
        if (lightsBudget > 0 && Math.random() > 0.3) {
          const light = new THREE.PointLight(
            isWarm ? this.config.warmColor.clone() : this.config.coolColor.clone(),
            baseIntensity,
            3.5,
            2
          );

          // Position light at the window world position
          const worldPos = new THREE.Vector3();
          child.getWorldPosition(worldPos);
          light.position.copy(worldPos);
          // Push slightly into the building interior
          light.position.z -= 0.5;

          this.scene.add(light);
          entry.light = light;
          lightsBudget--;
        }

        this.windows.push(entry);
      });
    }

    console.log(
      `[WindowLighting] ${this.windows.length} windows, ${this.activeLightCount} lights`
    );
  }
}
