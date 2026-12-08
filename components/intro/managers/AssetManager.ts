import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// ─── Configuration ────────────────────────────────────────────────────────────

export interface AssetManagerConfig {
  /** Base path for model files, e.g. '/models' */
  modelsPath: string;
  /** Whether to return procedural fallbacks when GLB loading fails */
  fallbackEnabled: boolean;
  /** Called during each file load: progress 0-100, item name */
  progressCallback?: (progress: number, item: string) => void;
  /** Called when an asset fails to load */
  errorCallback?: (error: Error, asset: string) => void;
}

// ─── Result types ─────────────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  hasGeometry: boolean;
  hasMaterials: boolean;
  hasUVMapping: boolean;
  warnings: string[];
}

export interface LoadedAsset {
  model: THREE.Group;
  animations: THREE.AnimationClip[];
  validation: ValidationResult;
  metadata: {
    fileName: string;
    loadTime: number;
    polyCount: number;
    materialCount: number;
    source: 'glb' | 'procedural';
  };
}

export interface CarModelResult {
  model: THREE.Group;
  wheels: THREE.Object3D[];
  animations: THREE.AnimationClip[];
  metadata: {
    source: 'glb' | 'procedural';
    polyCount: number;
    loadTime: number;
  };
}

// ─── AssetManager ─────────────────────────────────────────────────────────────

/**
 * Centralised loading, caching, and fallback system for all 3D assets.
 *
 * Key responsibilities:
 * - Load GLB/GLTF models from `/public/models/`
 * - Cache loaded assets in a Map to avoid redundant network requests
 * - Report granular loading progress via callback
 * - Validate model integrity (geometry presence, materials, UV mapping)
 * - Return procedural fallback objects when real models cannot be loaded
 */
export class AssetManager {
  private config: AssetManagerConfig;

  /** Primary asset cache: modelPath → LoadedAsset */
  private cache: Map<string, LoadedAsset> = new Map();

  /** De-duplication: prevents simultaneous loads of the same path */
  private inflight: Map<string, Promise<LoadedAsset>> = new Map();

  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;

  constructor(config: AssetManagerConfig) {
    this.config = config;
    this.gltfLoader = new GLTFLoader();

    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(
      'https://www.gstatic.com/draco/versioned/decoders/1.5.6/'
    );
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Load a car model with automatic fallback.
   *
   * 1. Tries `preferredModel` if supplied.
   * 2. Otherwise scans the `cars/` sub-directory for known GLB files.
   * 3. On any failure, returns a procedural fallback car when
   *    `config.fallbackEnabled` is true.
   */
  public async loadCarModel(preferredModel?: string): Promise<CarModelResult> {
    const startTime = performance.now();

    try {
      const modelPath = preferredModel ?? (await this.findBestCarModel());

      if (!modelPath) {
        throw new Error('No car model files found in models directory');
      }

      const asset = await this.loadGLTFModel(modelPath);

      return {
        model: asset.model,
        wheels: this.extractWheels(asset.model),
        animations: asset.animations,
        metadata: {
          source: 'glb',
          polyCount: asset.metadata.polyCount,
          loadTime: performance.now() - startTime,
        },
      };
    } catch (error) {
      const err = error as Error;
      console.warn('[AssetManager] GLB car load failed, using fallback:', err.message);

      if (this.config.errorCallback) {
        this.config.errorCallback(err, preferredModel ?? 'car-model');
      }

      if (!this.config.fallbackEnabled) {
        throw err;
      }

      const fallback = this.createFallbackCar();
      return {
        model: fallback,
        wheels: this.extractWheels(fallback),
        animations: [],
        metadata: {
          source: 'procedural',
          polyCount: this.calculatePolyCount(fallback),
          loadTime: performance.now() - startTime,
        },
      };
    }
  }

  /**
   * Load all building models available in the `buildings/` directory.
   * Individual failures are silently skipped; the rest are returned.
   */
  public async loadBuildingModels(): Promise<LoadedAsset[]> {
    const paths = await this.scanDirectory('buildings');
    const results = await Promise.allSettled(paths.map((p) => this.loadGLTFModel(p)));

    const assets: LoadedAsset[] = [];
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') {
        assets.push(r.value);
      } else {
        console.warn(`[AssetManager] Building load skipped: ${paths[i]}`);
      }
    });

    return assets;
  }

  /**
   * Load environment props (street furniture, lamp posts, etc.).
   * Capped at 5 models to avoid performance overhead.
   */
  public async loadEnvironmentProps(): Promise<LoadedAsset[]> {
    const paths = (await this.scanDirectory('environment')).slice(0, 5);
    const results = await Promise.allSettled(paths.map((p) => this.loadGLTFModel(p)));

    const assets: LoadedAsset[] = [];
    results.forEach((r) => {
      if (r.status === 'fulfilled') assets.push(r.value);
    });

    return assets;
  }

  /**
   * Validate a loaded model's integrity.
   *
   * Checks:
   * - At least one Mesh with geometry exists
   * - At least one Material is assigned
   * - At least one Mesh has UV coordinates (uv attribute)
   */
  public validateModelIntegrity(model: THREE.Group): ValidationResult {
    const warnings: string[] = [];
    let hasGeometry = false;
    let hasMaterials = false;
    let hasUVMapping = false;

    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      // Geometry check
      if (child.geometry && child.geometry.attributes.position) {
        hasGeometry = true;
      } else {
        warnings.push(`Mesh "${child.name}" has no geometry`);
      }

      // Material check
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        if (mats.some((m) => m instanceof THREE.Material)) {
          hasMaterials = true;
        } else {
          warnings.push(`Mesh "${child.name}" has invalid material`);
        }
      } else {
        warnings.push(`Mesh "${child.name}" has no material`);
      }

      // UV mapping check
      if (child.geometry?.attributes.uv) {
        hasUVMapping = true;
      }
    });

    if (!hasGeometry) warnings.push('Model contains no meshes with valid geometry');
    if (!hasMaterials) warnings.push('Model contains no valid materials');
    if (!hasUVMapping) warnings.push('Model contains no UV-mapped geometry');

    const valid = hasGeometry && hasMaterials;

    return { valid, hasGeometry, hasMaterials, hasUVMapping, warnings };
  }

  /**
   * Create a simple procedural car as a fallback.
   * Returns a THREE.Group with named child meshes so wheel extraction works.
   */
  public createFallbackCar(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'fallback-car';

    // Body
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      metalness: 0.8,
      roughness: 0.2,
    });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.6, 4.5),
      bodyMat
    );
    body.name = 'body';
    body.position.y = 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Cabin
    const cabinMat = new THREE.MeshStandardMaterial({
      color: 0x0d0d1a,
      metalness: 0.6,
      roughness: 0.3,
    });
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.5, 2.2),
      cabinMat
    );
    cabin.name = 'cabin';
    cabin.position.set(0, 0.95, -0.2);
    cabin.castShadow = true;
    group.add(cabin);

    // Wheels
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      metalness: 0.1,
      roughness: 0.9,
    });
    const wheelPositions: [number, number, number, string][] = [
      [-1.1,  0.25,  1.4, 'wheel-fl'],
      [ 1.1,  0.25,  1.4, 'wheel-fr'],
      [-1.1,  0.25, -1.4, 'wheel-rl'],
      [ 1.1,  0.25, -1.4, 'wheel-rr'],
    ];

    for (const [x, y, z, name] of wheelPositions) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16),
        wheelMat
      );
      wheel.name = name;
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, y, z);
      wheel.castShadow = true;
      group.add(wheel);
    }

    // Headlights (emissive)
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1.5,
    });
    for (const xOff of [-0.6, 0.6]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), headlightMat);
      hl.name = `headlight-${xOff > 0 ? 'r' : 'l'}`;
      hl.position.set(xOff, 0.5, 2.25);
      group.add(hl);
    }

    // Taillights (emissive red)
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xff0000,
      emissive: 0xff0000,
      emissiveIntensity: 1.0,
    });
    for (const xOff of [-0.6, 0.6]) {
      const tl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), taillightMat);
      tl.name = `taillight-${xOff > 0 ? 'r' : 'l'}`;
      tl.position.set(xOff, 0.5, -2.25);
      group.add(tl);
    }

    return group;
  }

  /** Return current cache statistics for monitoring / debugging. */
  public getCacheStats(): {
    loadedAssets: number;
    totalPolygons: number;
    totalLoadTime: number;
    memoryEstimateKB: string;
  } {
    let totalPolygons = 0;
    let totalLoadTime = 0;

    this.cache.forEach((asset) => {
      totalPolygons += asset.metadata.polyCount;
      totalLoadTime += asset.metadata.loadTime;
    });

    return {
      loadedAssets: this.cache.size,
      totalPolygons,
      totalLoadTime: Math.round(totalLoadTime),
      memoryEstimateKB: `${Math.round(totalPolygons * 0.1)}KB`,
    };
  }

  /**
   * Retrieve a cached asset by its model path without triggering a load.
   * Returns `null` if not yet in cache.
   */
  public getCachedAsset(modelPath: string): LoadedAsset | null {
    return this.cache.get(modelPath) ?? null;
  }

  /**
   * Dispose all cached assets and free GPU/CPU memory.
   * Should be called when the scene is unmounted.
   */
  public dispose(): void {
    this.cache.forEach((asset) => {
      asset.model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          const mats = Array.isArray(child.material)
            ? child.material
            : [child.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    });

    this.cache.clear();
    this.inflight.clear();
    this.dracoLoader.dispose();
  }

  // ─── Internal helpers ────────────────────────────────────────────────────────

  /**
   * Load and cache a single GLTF/GLB file.
   * Concurrent calls for the same path share the same Promise.
   */
  private async loadGLTFModel(modelPath: string): Promise<LoadedAsset> {
    // Cache hit
    if (this.cache.has(modelPath)) {
      return this.cache.get(modelPath)!;
    }

    // In-flight de-duplication
    if (this.inflight.has(modelPath)) {
      return this.inflight.get(modelPath)!;
    }

    const promise = new Promise<LoadedAsset>((resolve, reject) => {
      const startTime = performance.now();
      const fileName = modelPath.split('/').pop() ?? 'model';

      this.gltfLoader.load(
        modelPath,
        (gltf) => {
          const loadTime = performance.now() - startTime;
          const model = gltf.scene;

          this.optimizeModel(model);

          const polyCount = this.calculatePolyCount(model);
          const materialCount = this.calculateMaterialCount(model);
          const validation = this.validateModelIntegrity(model);

          if (!validation.valid) {
            console.warn(
              `[AssetManager] Model "${fileName}" failed integrity check:`,
              validation.warnings
            );
          }

          const asset: LoadedAsset = {
            model,
            animations: gltf.animations ?? [],
            validation,
            metadata: {
              fileName,
              loadTime,
              polyCount,
              materialCount,
              source: 'glb',
            },
          };

          this.cache.set(modelPath, asset);
          console.log(
            `[AssetManager] ✅ ${fileName} — ${polyCount} polys, ` +
            `${materialCount} materials, ${loadTime.toFixed(1)}ms`
          );
          resolve(asset);
        },
        (event) => {
          // Progress event
          if (this.config.progressCallback && event.total > 0) {
            const pct = (event.loaded / event.total) * 100;
            this.config.progressCallback(pct, modelPath.split('/').pop() ?? 'model');
          }
        },
        (error) => {
          console.error(`[AssetManager] ❌ Failed: ${modelPath}`, error);
          reject(new Error(`Failed to load GLTF: ${modelPath}`));
        }
      );
    });

    this.inflight.set(modelPath, promise);

    try {
      const result = await promise;
      return result;
    } finally {
      this.inflight.delete(modelPath);
    }
  }

  /**
   * Scan the known files in a model sub-directory by probing with HEAD requests.
   * Only includes paths that actually resolve (HTTP 200).
   */
  private async scanDirectory(
    category: 'cars' | 'buildings' | 'environment'
  ): Promise<string[]> {
    const base = `${this.config.modelsPath}/${category}`;
    const knownFiles: Record<string, string[]> = {
      cars: [
        'bmw-m4.glb',
        'sports-car.glb',
        'box-animated.glb',
        'duck.glb',
      ],
      buildings: ['city.glb'],
      environment: [],
    };

    const candidates = (knownFiles[category] ?? []).map((f) => `${base}/${f}`);
    const available: string[] = [];

    for (const path of candidates) {
      try {
        const res = await fetch(path, { method: 'HEAD' });
        if (res.ok) available.push(path);
      } catch {
        // Network error or file not found — skip silently
      }
    }

    return available;
  }

  /**
   * Select the highest-priority car model from available files.
   */
  private async findBestCarModel(): Promise<string | null> {
    const available = await this.scanDirectory('cars');
    if (available.length === 0) return null;

    // Preference list (first match wins)
    const priority = [
      'bmw-m4',
      'sports-car',
      'racing',
      'lamborghini',
      'ferrari',
      'porsche',
      'car',
      'vehicle',
      'box-animated',
      'duck',
    ];

    for (const keyword of priority) {
      const match = available.find((p) =>
        p.toLowerCase().includes(keyword)
      );
      if (match) {
        console.log(`[AssetManager] 🚗 Selected car model: ${match}`);
        return match;
      }
    }

    return available[0]; // Fallback to whatever is available
  }

  /** Extract wheel/tire/rim nodes from a loaded car model by name. */
  private extractWheels(model: THREE.Group): THREE.Object3D[] {
    const wheels: THREE.Object3D[] = [];
    const keywords = ['wheel', 'tire', 'rim', 'roue', 'tyre'];

    model.traverse((child) => {
      const n = child.name.toLowerCase();
      if (keywords.some((k) => n.includes(k))) {
        wheels.push(child);
      }
    });

    return wheels;
  }

  /** Enable shadows and ensure basic PBR properties are set. */
  private optimizeModel(scene: THREE.Group): void {
    scene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      child.castShadow = true;
      child.receiveShadow = true;

      if (child.geometry) {
        child.geometry.computeBoundingSphere();
        child.geometry.computeBoundingBox();
      }

      if (child.material instanceof THREE.MeshStandardMaterial) {
        // Fill in sensible defaults without overwriting artist values
        if (child.material.metalness === undefined) child.material.metalness = 0.1;
        if (child.material.roughness === undefined) child.material.roughness = 0.5;
        child.material.envMapIntensity = 1.0;
      }
    });
  }

  private calculatePolyCount(object: THREE.Object3D): number {
    let count = 0;
    object.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const geo = child.geometry;
        if (geo.index) {
          count += geo.index.count / 3;
        } else if (geo.attributes.position) {
          count += geo.attributes.position.count / 3;
        }
      }
    });
    return Math.floor(count);
  }

  private calculateMaterialCount(object: THREE.Object3D): number {
    const uuids = new Set<string>();
    object.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        mats.forEach((m) => uuids.add(m.uuid));
      }
    });
    return uuids.size;
  }
}
