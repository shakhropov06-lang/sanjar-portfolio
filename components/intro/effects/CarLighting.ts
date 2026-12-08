import * as THREE from 'three';

// ─── Configuration ────────────────────────────────────────────────────────────

export interface CarLightingConfig {
  /** SpotLight intensity for headlight beams. Default: 3.0 */
  headlightIntensity?: number;
  /** PointLight intensity for rear/brake taillights. Default: 1.5 */
  taillightIntensity?: number;
  /** PointLight intensity for underglow. Default: 1.2 */
  underglowIntensity?: number;
  /** Multiplier applied to brake lights when decelerating. Default: 3.0 */
  brakeIntensityMultiplier?: number;
  /** How fast the underglow hue cycles (full cycle per second). Default: 0.08 */
  underglowCycleSpeed?: number;
  /** Emergency/indicator blink rate in Hz. Default: 2.0 */
  indicatorFrequency?: number;
}

export type IndicatorSide = 'left' | 'right' | 'both' | 'off';

// ─── Headlight beam geometry ──────────────────────────────────────────────────

/**
 * Create a single volumetric headlight beam using a cone mesh with additive
 * blending so it appears to glow against the night sky.
 */
function createHeadlightBeamMesh(): THREE.Mesh {
  // ConeGeometry: radiusTop=0 (tip), radiusBottom=wide end, height=beam length
  const geometry = new THREE.ConeGeometry(0.0, 1.6, 16, 1, true);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffcc,
    transparent: true,
    opacity: 0.08,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'headlightBeam';
  return mesh;
}

// ─── CarLighting ──────────────────────────────────────────────────────────────

/**
 * CarLighting attaches a complete dynamic lighting rig to a car Group.
 *
 * Lights added:
 *  • 2 × THREE.SpotLight  — headlight beams (front, point forward +Z)
 *  • 2 × cone Mesh        — volumetric beam visuals for each headlight
 *  • 2 × THREE.PointLight — taillights / brake lights (rear, red)
 *  • 4 × THREE.PointLight — underglow (bottom corners, HSL cycling)
 *
 * Usage:
 * ```ts
 * const lighting = new CarLighting(carGroup, scene);
 * // in animation loop:
 * lighting.update(deltaTime, carSpeed, isDecelerating);
 * // on teardown:
 * lighting.dispose();
 * ```
 */
export class CarLighting {
  // ── Headlights ──────────────────────────────────────────────────────────────
  private headlightLeft: THREE.SpotLight;
  private headlightRight: THREE.SpotLight;
  private beamLeft: THREE.Mesh;
  private beamRight: THREE.Mesh;

  // ── Taillights / brake lights ────────────────────────────────────────────────
  private taillightLeft: THREE.PointLight;
  private taillightRight: THREE.PointLight;

  // ── Underglow ────────────────────────────────────────────────────────────────
  private underglowLights: THREE.PointLight[] = [];

  // ── Indicator lights ─────────────────────────────────────────────────────────
  private indicatorLeftMesh: THREE.Mesh;
  private indicatorRightMesh: THREE.Mesh;

  // ── State ────────────────────────────────────────────────────────────────────
  private time: number = 0;
  private indicatorSide: IndicatorSide = 'off';
  private previousSpeed: number = 0;

  // ── Config ───────────────────────────────────────────────────────────────────
  private readonly cfg: Required<CarLightingConfig>;

  // ── References for dispose ───────────────────────────────────────────────────
  private readonly carGroup: THREE.Group;
  private readonly scene: THREE.Scene;

  // Helper color reused each frame to avoid allocations
  private readonly _hslColor = new THREE.Color();

  constructor(
    carGroup: THREE.Group,
    scene: THREE.Scene,
    config: CarLightingConfig = {}
  ) {
    this.carGroup = carGroup;
    this.scene = scene;

    this.cfg = {
      headlightIntensity: config.headlightIntensity ?? 3.0,
      taillightIntensity: config.taillightIntensity ?? 1.5,
      underglowIntensity: config.underglowIntensity ?? 1.2,
      brakeIntensityMultiplier: config.brakeIntensityMultiplier ?? 3.0,
      underglowCycleSpeed: config.underglowCycleSpeed ?? 0.08,
      indicatorFrequency: config.indicatorFrequency ?? 2.0,
    };

    // Build the lights and attach them
    [this.headlightLeft, this.beamLeft] = this.createHeadlight(-0.72, 0.82, 2.2);
    [this.headlightRight, this.beamRight] = this.createHeadlight(0.72, 0.82, 2.2);

    [this.taillightLeft] = this.createTaillight(-0.72, 0.82, -2.2);
    [this.taillightRight] = this.createTaillight(0.72, 0.82, -2.2);

    this.createUnderglow();

    [this.indicatorLeftMesh] = this.createIndicatorMesh(-0.72, 0.82, 2.15, 0xff8800);
    [this.indicatorRightMesh] = this.createIndicatorMesh(0.72, 0.82, 2.15, 0xff8800);
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  /**
   * Main per-frame update.
   *
   * @param deltaTime  seconds since last frame
   * @param carSpeed   current car speed (any unit; used for relative comparison)
   * @param isDecelerating  explicit deceleration flag (activates brake lights)
   */
  public update(
    deltaTime: number,
    carSpeed: number,
    isDecelerating: boolean
  ): void {
    this.time += deltaTime;

    // Derive deceleration from speed change if caller doesn't track it
    const speedDropped = carSpeed < this.previousSpeed - 0.01;
    const braking = isDecelerating || speedDropped;
    this.previousSpeed = carSpeed;

    this.updateBrakeLights(braking);
    this.updateUnderglow();
    this.updateIndicators();
    this.syncHeadlightIntensity(carSpeed);
  }

  /**
   * Activate/deactivate emergency or turn indicator lights.
   *
   * @param side  'left' | 'right' | 'both' | 'off'
   */
  public setIndicator(side: IndicatorSide): void {
    this.indicatorSide = side;
  }

  /**
   * Override underglow color directly (bypasses HSL cycling until next update).
   */
  public setUnderglowColor(color: THREE.Color): void {
    this.underglowLights.forEach((light) => light.color.copy(color));
  }

  /**
   * Clean up all geometries, materials, lights and remove them from scene/car.
   */
  public dispose(): void {
    // Headlights
    this.removeSpotLight(this.headlightLeft);
    this.removeSpotLight(this.headlightRight);

    // Beam meshes
    this.disposeBeam(this.beamLeft);
    this.disposeBeam(this.beamRight);

    // Taillights
    this.carGroup.remove(this.taillightLeft);
    this.taillightLeft.dispose();
    this.carGroup.remove(this.taillightRight);
    this.taillightRight.dispose();

    // Underglow
    this.underglowLights.forEach((light) => {
      this.carGroup.remove(light);
      light.dispose();
    });
    this.underglowLights = [];

    // Indicators
    this.disposeIndicator(this.indicatorLeftMesh);
    this.disposeIndicator(this.indicatorRightMesh);
  }

  // ─── Light creation helpers ──────────────────────────────────────────────────

  /**
   * Build one headlight SpotLight + volumetric beam cone and attach to carGroup.
   * Returns [SpotLight, beam Mesh].
   */
  private createHeadlight(
    x: number,
    y: number,
    z: number
  ): [THREE.SpotLight, THREE.Mesh] {
    const spot = new THREE.SpotLight(0xffffcc, this.cfg.headlightIntensity);
    spot.name = `headlight_${x < 0 ? 'L' : 'R'}`;
    spot.position.set(x, y, z);
    spot.angle = Math.PI / 7;       // ~26° half-angle — tight beam
    spot.penumbra = 0.25;           // soft edge
    spot.decay = 1.8;
    spot.distance = 28;
    spot.castShadow = false;        // Keep shadow budget for environment lights

    // The target sits far in front of the car (+Z direction)
    const target = new THREE.Object3D();
    target.position.set(x, y - 0.3, z + 20);
    this.carGroup.add(target);
    spot.target = target;

    this.carGroup.add(spot);

    // ── Volumetric beam cone ──────────────────────────────────────────────────
    const beam = createHeadlightBeamMesh();
    // Cone tip at the light source, opening toward +Z
    // Default cone: axis along Y, tip at top.  We rotate so the opening faces +Z.
    beam.rotation.x = -Math.PI / 2;
    // Translate so tip lines up with the SpotLight position
    beam.position.set(x, y - 0.15, z + 4); // center of the beam 4 units ahead
    beam.scale.set(1, 8, 1);               // elongate along the beam direction
    this.carGroup.add(beam);

    return [spot, beam];
  }

  /**
   * Build one taillight PointLight and attach to carGroup.
   * Returns [PointLight].
   */
  private createTaillight(
    x: number,
    y: number,
    z: number
  ): [THREE.PointLight] {
    const light = new THREE.PointLight(0xff2200, this.cfg.taillightIntensity, 4, 2);
    light.name = `taillight_${x < 0 ? 'L' : 'R'}`;
    light.position.set(x, y, z);
    this.carGroup.add(light);
    return [light];
  }

  /**
   * Build four underglow PointLights (one per wheel corner) and attach to carGroup.
   */
  private createUnderglow(): void {
    const corners: [number, number, number][] = [
      [-1.0, 0.05, 1.4],   // front-left
      [ 1.0, 0.05, 1.4],   // front-right
      [-1.0, 0.05, -1.4],  // rear-left
      [ 1.0, 0.05, -1.4],  // rear-right
    ];

    corners.forEach(([x, y, z]) => {
      const light = new THREE.PointLight(0x00ffff, this.cfg.underglowIntensity, 3.5, 2);
      light.name = 'underglow';
      light.position.set(x, y, z);
      this.carGroup.add(light);
      this.underglowLights.push(light);
    });
  }

  /**
   * Build a small indicator mesh (orange box) and attach to carGroup.
   * Returns [Mesh] in a tuple for destructuring symmetry.
   */
  private createIndicatorMesh(
    x: number,
    y: number,
    z: number,
    color: number
  ): [THREE.Mesh] {
    const geo = new THREE.BoxGeometry(0.12, 0.05, 0.03);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color),
      emissiveIntensity: 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `indicator_${x < 0 ? 'L' : 'R'}`;
    mesh.position.set(x, y, z);
    this.carGroup.add(mesh);
    return [mesh];
  }

  // ─── Per-frame update helpers ─────────────────────────────────────────────────

  /**
   * Set brake light intensity and emissive based on deceleration state.
   */
  private updateBrakeLights(braking: boolean): void {
    const targetIntensity = braking
      ? this.cfg.taillightIntensity * this.cfg.brakeIntensityMultiplier
      : this.cfg.taillightIntensity;

    this.taillightLeft.intensity = targetIntensity;
    this.taillightRight.intensity = targetIntensity;
    this.taillightLeft.color.set(braking ? 0xff0000 : 0xff2200);
    this.taillightRight.color.set(braking ? 0xff0000 : 0xff2200);
  }

  /**
   * Cycle underglow hue over time using HSL interpolation.
   */
  private updateUnderglow(): void {
    // hue progresses from 0→1 continuously
    const hue = (this.time * this.cfg.underglowCycleSpeed) % 1.0;
    this._hslColor.setHSL(hue, 1.0, 0.55);

    this.underglowLights.forEach((light) => {
      light.color.copy(this._hslColor);
    });
  }

  /**
   * Blink indicator meshes based on active side and elapsed time.
   */
  private updateIndicators(): void {
    const blinkOn =
      Math.sin(this.time * this.cfg.indicatorFrequency * Math.PI * 2) > 0;

    const leftActive =
      this.indicatorSide === 'left' || this.indicatorSide === 'both';
    const rightActive =
      this.indicatorSide === 'right' || this.indicatorSide === 'both';

    this.setIndicatorEmissive(
      this.indicatorLeftMesh,
      leftActive && blinkOn
    );
    this.setIndicatorEmissive(
      this.indicatorRightMesh,
      rightActive && blinkOn
    );
  }

  /**
   * Slightly dim headlights at very low speeds to simulate idle warmup.
   */
  private syncHeadlightIntensity(speed: number): void {
    // Full intensity above 0.1 speed units; dim below
    const t = Math.min(speed / 0.1, 1.0);
    const intensity = THREE.MathUtils.lerp(
      this.cfg.headlightIntensity * 0.6,
      this.cfg.headlightIntensity,
      t
    );
    this.headlightLeft.intensity = intensity;
    this.headlightRight.intensity = intensity;

    // Mirror intensity on beam meshes
    const beamOpacity = THREE.MathUtils.lerp(0.04, 0.08, t);
    (this.beamLeft.material as THREE.MeshBasicMaterial).opacity = beamOpacity;
    (this.beamRight.material as THREE.MeshBasicMaterial).opacity = beamOpacity;
  }

  // ─── Disposal helpers ────────────────────────────────────────────────────────

  private removeSpotLight(light: THREE.SpotLight): void {
    this.carGroup.remove(light.target);
    this.carGroup.remove(light);
    light.dispose();
  }

  private disposeBeam(mesh: THREE.Mesh): void {
    this.carGroup.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }

  private disposeIndicator(mesh: THREE.Mesh): void {
    this.carGroup.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }

  // ─── Misc helpers ────────────────────────────────────────────────────────────

  private setIndicatorEmissive(mesh: THREE.Mesh, active: boolean): void {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = active ? 3.0 : 0.0;
  }
}
