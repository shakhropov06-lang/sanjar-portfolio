import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AssetManager } from './intro/managers/AssetManager';

// ─── Configuration ────────────────────────────────────────────────────────────

interface CarConfig {
  fallbackMode: 'enhanced' | 'basic';
  enableEffects: boolean;
  /**
   * Optional AssetManager instance.
   * When provided, CarModel attempts GLB loading via the AssetManager before
   * falling back to the built-in procedural car.
   */
  assetManager?: AssetManager;
  /** Override the preferred GLB model path (e.g. '/models/cars/bmw-m4.glb'). */
  preferredModel?: string;
}

// ─── CarModel ─────────────────────────────────────────────────────────────────

/**
 * CarModel manages loading and animation of the portfolio intro car.
 *
 * Loading strategy (in order):
 * 1. If `config.assetManager` is provided, delegate to AssetManager.loadCarModel()
 *    which tries GLB files and auto-selects from /public/models/cars/.
 * 2. If no AssetManager, attempt a direct GLB load via GLTFLoader.
 * 3. If both fail (or no AssetManager), build the procedural car as a fallback.
 *
 * PBR materials applied to car body: metalness 0.8–1.0, roughness 0.1–0.3.
 * Headlights and taillights use emissive materials regardless of model source.
 */
export class CarModel {
  public model: THREE.Group | null = null;
  private wheels: THREE.Object3D[] = [];
  private config: CarConfig;

  /** True when the active model came from a GLB file. */
  private isGLBModel = false;

  constructor(config: CarConfig = { fallbackMode: 'enhanced', enableEffects: true }) {
    this.config = config;
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  /**
   * Load the car and add it to the given scene.
   *
   * Returns the root THREE.Group of the loaded/generated car.
   */
  async loadModel(scene: THREE.Scene): Promise<THREE.Group> {
    // ── Path 1: AssetManager (GLB with fallback built-in) ─────────────────────
    if (this.config.assetManager) {
      try {
        const result = await this.config.assetManager.loadCarModel(
          this.config.preferredModel
        );

        const carGroup = result.model;
        this.isGLBModel = result.metadata.source === 'glb';

        if (this.isGLBModel) {
          this.scaleAndCenter(carGroup);
          this.applyPBRMaterials(carGroup);
          console.log(
            `✅ Car loaded via AssetManager (GLB) — ${result.metadata.polyCount} polys`
          );
        } else {
          // AssetManager returned a procedural fallback — still apply PBR tweaks
          console.log('ℹ️  AssetManager returned procedural fallback car');
        }

        this.findWheels(carGroup);
        scene.add(carGroup);
        this.model = carGroup;
        return carGroup;
      } catch (err) {
        console.warn(
          '[CarModel] AssetManager load failed, trying direct GLB:',
          err
        );
      }
    }

    // ── Path 2: Direct GLB load (no AssetManager) ────────────────────────────
    try {
      const carGroup = await this.loadGLB(
        this.config.preferredModel ?? '/models/cars/sports-car.glb'
      );
      this.scaleAndCenter(carGroup);
      this.applyPBRMaterials(carGroup);
      this.findWheels(carGroup);
      this.isGLBModel = true;
      scene.add(carGroup);
      this.model = carGroup;
      console.log('✅ Car loaded via direct GLB, wheels:', this.wheels.length);
      return carGroup;
    } catch (err) {
      console.warn('[CarModel] Direct GLB failed, building procedural car:', err);
    }

    // ── Path 3: Procedural fallback ──────────────────────────────────────────
    const carGroup = this.buildProceduralCar();
    this.isGLBModel = false;
    scene.add(carGroup);
    this.model = carGroup;
    return carGroup;
  }

  /** Rotate wheels by `speed` radians this frame (works for both GLB and procedural). */
  public animateWheels(speed: number): void {
    this.wheels.forEach((w) => {
      // GLB wheels typically rotate around X; procedural wheels are cylinder groups
      // whose tire meshes are already rotated Z=π/2, so X rotation spins them correctly.
      w.rotation.x += speed;
    });
  }

  /** Return the root group (or null if not yet loaded). */
  public getModel(): THREE.Group | null {
    return this.model;
  }

  /** Whether the currently active model originated from a GLB file. */
  public get loadedFromGLB(): boolean {
    return this.isGLBModel;
  }

  /** Number of wheel nodes currently tracked. */
  public get wheelCount(): number {
    return this.wheels.length;
  }

  // ─── Private helpers ─────────────────────────────────────────────────────────

  /** Load a GLB file and return its root scene group. */
  private loadGLB(path: string): Promise<THREE.Group> {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(path, (gltf) => resolve(gltf.scene), undefined, reject);
    });
  }

  /**
   * Scale and centre the group so it fits a ~4.5-unit bounding box and
   * sits flush on the Y=0 plane.
   */
  private scaleAndCenter(group: THREE.Group): void {
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0) group.scale.setScalar(4.5 / maxDim);

    const box2 = new THREE.Box3().setFromObject(group);
    const center = box2.getCenter(new THREE.Vector3());
    group.position.x = -center.x;
    group.position.z = -center.z;
    group.position.y = -box2.min.y;
  }

  /**
   * Apply / enhance PBR materials on a loaded GLB model.
   *
   * Rules:
   * - Car body / paint meshes → metalness 0.9, roughness 0.2
   * - Chrome / trim meshes    → metalness 1.0, roughness 0.05
   * - Glass / window meshes   → transparent, low roughness
   * - Wheel / tire meshes     → metalness 0.1, roughness 0.9
   * - Headlight meshes        → white emissive
   * - Taillight meshes        → red emissive
   * - All others              → ensure envMapIntensity is set
   */
  private applyPBRMaterials(group: THREE.Group): void {
    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      child.castShadow = true;
      child.receiveShadow = true;

      const name = child.name.toLowerCase();

      // ── Headlights ───────────────────────────────────────────────────────
      if (
        name.includes('headlight') ||
        name.includes('head_light') ||
        name.includes('front_light') ||
        name.includes('headlamp')
      ) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xffffcc,
          emissiveIntensity: 2.0,
          metalness: 0.2,
          roughness: 0.1,
        });
        return;
      }

      // ── Taillights ───────────────────────────────────────────────────────
      if (
        name.includes('taillight') ||
        name.includes('tail_light') ||
        name.includes('rear_light') ||
        name.includes('brake')
      ) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0xff2200,
          emissive: 0xff2200,
          emissiveIntensity: 1.5,
          metalness: 0.2,
          roughness: 0.1,
        });
        return;
      }

      // ── Glass / windows ─────────────────────────────────────────────────
      if (
        name.includes('glass') ||
        name.includes('window') ||
        name.includes('windshield') ||
        name.includes('windscreen')
      ) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: 0x334455,
          metalness: 0.0,
          roughness: 0.05,
          transmission: 0.85,
          transparent: true,
          opacity: 0.6,
          envMapIntensity: 1.5,
        });
        return;
      }

      // ── Tires / rubber ──────────────────────────────────────────────────
      if (
        name.includes('tire') ||
        name.includes('tyre') ||
        name.includes('rubber')
      ) {
        this.ensureStandardMaterial(child);
        const mat = child.material as THREE.MeshStandardMaterial;
        mat.metalness = 0.05;
        mat.roughness = 0.95;
        mat.needsUpdate = true;
        return;
      }

      // ── Chrome / rims / trim ────────────────────────────────────────────
      if (
        name.includes('chrome') ||
        name.includes('rim') ||
        name.includes('trim') ||
        name.includes('exhaust') ||
        name.includes('bumper')
      ) {
        this.ensureStandardMaterial(child);
        const mat = child.material as THREE.MeshStandardMaterial;
        mat.metalness = 1.0;
        mat.roughness = 0.05;
        mat.envMapIntensity = 2.0;
        mat.needsUpdate = true;
        return;
      }

      // ── Wheel groups (when the wheel node itself is a mesh) ──────────────
      if (
        name.includes('wheel') ||
        name.includes('roue')
      ) {
        this.ensureStandardMaterial(child);
        const mat = child.material as THREE.MeshStandardMaterial;
        // Only override if values look like defaults — respect artist intent
        if (mat.metalness < 0.5) {
          mat.metalness = 0.1;
          mat.roughness = 0.9;
        }
        mat.envMapIntensity = 1.0;
        mat.needsUpdate = true;
        return;
      }

      // ── Car body / paint (default for everything else on a car) ─────────
      if (child.material instanceof THREE.MeshStandardMaterial) {
        // Boost metalness to PBR car-paint range: 0.8–1.0
        if (child.material.metalness < 0.8) {
          child.material.metalness = 0.9;
        }
        // Tighten roughness to 0.1–0.3 for glossy paint
        if (child.material.roughness > 0.3) {
          child.material.roughness = 0.2;
        }
        child.material.envMapIntensity = 1.5;
        child.material.needsUpdate = true;
      } else if (!(child.material instanceof THREE.MeshPhysicalMaterial)) {
        // Convert non-PBR materials to MeshStandardMaterial with paint defaults
        const oldMat = child.material as THREE.MeshBasicMaterial | THREE.Material;
        const color =
          'color' in oldMat
            ? (oldMat as THREE.MeshBasicMaterial).color
            : new THREE.Color(0x1a1a2e);
        child.material = new THREE.MeshStandardMaterial({
          color,
          metalness: 0.9,
          roughness: 0.2,
          envMapIntensity: 1.5,
        });
      }
    });
  }

  /**
   * Ensure the mesh has a MeshStandardMaterial instance we can mutate.
   * Converts basic/phong materials to MeshStandardMaterial, preserving colour.
   */
  private ensureStandardMaterial(mesh: THREE.Mesh): void {
    if (
      !(mesh.material instanceof THREE.MeshStandardMaterial) &&
      !(mesh.material instanceof THREE.MeshPhysicalMaterial)
    ) {
      const oldMat = mesh.material as THREE.MeshBasicMaterial | THREE.Material;
      const color =
        'color' in oldMat
          ? (oldMat as THREE.MeshBasicMaterial).color
          : new THREE.Color(0x111111);
      mesh.material = new THREE.MeshStandardMaterial({ color });
    }
  }

  /**
   * Find all wheel nodes in a loaded model by common naming conventions.
   * Works for both GLB models (wheel_fl, Wheel_FR, …) and procedural cars.
   */
  private findWheels(group: THREE.Group): void {
    this.wheels = [];
    const keywords = ['wheel', 'tire', 'tyre', 'rim', 'roue'];

    group.traverse((child) => {
      const name = child.name.toLowerCase();
      // Match exact Ferrari/sports-car node names too
      if (
        name === 'wheel_fl' || name === 'wheel_fr' ||
        name === 'wheel_rl' || name === 'wheel_rr' ||
        keywords.some((k) => name.includes(k))
      ) {
        this.wheels.push(child);
        console.log('🔵 Wheel found:', child.name);
      }
    });
  }

  // ─── Procedural car ───────────────────────────────────────────────────────────

  /**
   * Build a detailed procedural car as the ultimate fallback.
   * This preserves the original appearance including PBR materials,
   * emissive headlights/taillights, chrome rims, and detailed wheels.
   */
  private buildProceduralCar(): THREE.Group {
    const car = new THREE.Group();

    // PBR car paint — metalness 0.9, roughness 0.2 (spec: 0.8–1.0 / 0.1–0.3)
    const paintMat = new THREE.MeshStandardMaterial({
      color: 0xcc0000,
      metalness: 0.9,
      roughness: 0.2,
      envMapIntensity: 1.5,
    });
    const blackMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      metalness: 0.3,
      roughness: 0.7,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x334455,
      metalness: 0.0,
      roughness: 0.05,
      transmission: 0.85,
      transparent: true,
      opacity: 0.5,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      metalness: 1.0,
      roughness: 0.05,
      envMapIntensity: 2.0,
    });

    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 4.2), paintMat);
    body.name = 'body';
    body.position.set(0, 0.58, 0);
    body.castShadow = true;
    car.add(body);

    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 2.1), paintMat);
    cabin.name = 'cabin';
    cabin.position.set(0, 1.13, -0.1);
    cabin.castShadow = true;
    car.add(cabin);

    // Windshield
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.58), glassMat);
    windshield.name = 'windshield';
    windshield.position.set(0, 1.1, 0.98);
    windshield.rotation.x = -0.38;
    car.add(windshield);

    // Bumpers
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.3, roughness: 0.6 });
    const bumperGeo = new THREE.BoxGeometry(2.05, 0.22, 0.16);
    const bumperF = new THREE.Mesh(bumperGeo, bumperMat);
    bumperF.name = 'bumper-front';
    bumperF.position.set(0, 0.38, 2.18);
    car.add(bumperF);
    const bumperR = bumperF.clone();
    bumperR.name = 'bumper-rear';
    bumperR.position.z = -2.18;
    car.add(bumperR);

    // ── Headlights (emissive white/warm) ─────────────────────────────────────
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffaa,
      emissiveIntensity: 2.0,
    });
    for (const [x, y, z] of [[-0.72, 0.82, 2.14], [0.72, 0.82, 2.14]] as [number, number, number][]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.05), headlightMat);
      hl.name = `headlight-${x > 0 ? 'r' : 'l'}`;
      hl.position.set(x, y, z);
      car.add(hl);
    }

    // ── Taillights (emissive red) ─────────────────────────────────────────────
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xff0000,
      emissive: 0xff2200,
      emissiveIntensity: 1.5,
    });
    for (const [x, y, z] of [[-0.7, 0.82, -2.14], [0.7, 0.82, -2.14]] as [number, number, number][]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.05), taillightMat);
      tl.name = `taillight-${x > 0 ? 'r' : 'l'}`;
      tl.position.set(x, y, z);
      car.add(tl);
    }

    // ── Wheels ───────────────────────────────────────────────────────────────
    const wR = 0.38, wW = 0.25;
    const wPos: [number, number, number, string][] = [
      [-1.02, wR, 1.45, 'FL'],
      [ 1.02, wR, 1.45, 'FR'],
      [-1.02, wR, -1.45, 'RL'],
      [ 1.02, wR, -1.45, 'RR'],
    ];

    wPos.forEach(([x, y, z, label]) => {
      const wheel = this.makeWheel(wR, wW, chromeMat, blackMat);
      wheel.position.set(x, y, z);
      wheel.name = `Wheel_${label}`;
      car.add(wheel);
      this.wheels.push(wheel);
    });

    this.model = car;
    return car;
  }

  /**
   * Build a detailed wheel group with tyre, rim, spokes, and centre cap.
   * The group is oriented so that X-axis rotation spins the wheel forward.
   */
  private makeWheel(
    radius: number,
    width: number,
    rimMat: THREE.Material,
    tireMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();

    // Tyre
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 36),
      tireMat
    );
    tire.name = 'tire';
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);

    // Rim
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width * 0.82, 32),
      rimMat
    );
    rim.name = 'rim';
    rim.rotation.z = Math.PI / 2;
    g.add(rim);

    // Spokes
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.7, radius * 0.13, radius * 0.85),
        rimMat
      );
      spoke.rotation.x = angle;
      spoke.position.set(
        0,
        Math.sin(angle) * radius * 0.3,
        Math.cos(angle) * radius * 0.3
      );
      g.add(spoke);
    }

    // Centre cap
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.11, radius * 0.11, width + 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x111111 })
    );
    cap.rotation.z = Math.PI / 2;
    g.add(cap);

    return g;
  }
}
