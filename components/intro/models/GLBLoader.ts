import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// ─── Configuration & Types ────────────────────────────────────────────────────

/** Options for a single model load operation. */
export interface ModelLoadingOptions {
  /** When true, embedded animation clips are extracted and returned. Default: true */
  preserveAnimations?: boolean;
  /** Material overrides keyed by mesh/material name. */
  materialOverrides?: Record<string, THREE.Material>;
  /** Uniform scale factor applied to the root group. Default: 1 */
  scale?: number;
  /** World-space position applied to the root group after loading. */
  position?: THREE.Vector3;
  /** Whether every mesh in the model should cast shadows. Default: true */
  castShadows?: boolean;
  /** Whether every mesh in the model should receive shadows. Default: true */
  receiveShadows?: boolean;
}

/** Result returned by a successful model load. */
export interface ModelResult {
  /** Root THREE.Group containing the full scene hierarchy. */
  model: THREE.Group;
  /** Animation clips embedded in the GLTF file (empty array when none). */
  animations: THREE.AnimationClip[];
  /** Flat list of unique materials found in the model. */
  materials: THREE.Material[];
  /** Axis-aligned bounding box of the root group. */
  boundingBox: THREE.Box3;
  /** Total vertex count across all meshes. */
  vertexCount: number;
}

/** Result of model validation. */
export interface ValidationResult {
  /** True when the model meets all structural requirements. */
  valid: boolean;
  /** Reason for failure when valid is false. */
  reason?: string;
  /** Non-fatal observations that don't block usage. */
  warnings: string[];
  /** Counted vertices in the model. */
  vertexCount: number;
}

/** Vertex-count range considered acceptable for car / scene models. */
const VERTEX_COUNT_MIN = 1_000;
const VERTEX_COUNT_MAX = 50_000;

// ─── GLBLoader ────────────────────────────────────────────────────────────────

/**
 * Specialized loader for GLB and GLTF model files.
 *
 * Wraps Three.js `GLTFLoader` with car/scene-specific concerns:
 * - PBR material property preservation
 * - Automatic shadow configuration for every mesh
 * - Animation clip extraction
 * - Geometry optimisation (bounding volumes, vertex deduplication)
 * - Vertex-count validation (1k–50k range)
 *
 * Example usage:
 * ```ts
 * const loader = new GLBLoader();
 * const { model, animations } = await loader.loadModel(
 *   '/models/cars/sports-car.glb',
 *   { castShadows: true, scale: 1.5 }
 * );
 * scene.add(model);
 * ```
 */
export class GLBLoader {
  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;

  constructor() {
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(
      'https://www.gstatic.com/draco/versioned/decoders/1.5.6/'
    );

    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Load a GLB or GLTF file and return a fully processed `ModelResult`.
   *
   * Processing pipeline:
   * 1. Load raw GLTF via Three.js loader
   * 2. Apply material overrides (if provided)
   * 3. Process / preserve PBR material properties
   * 4. Configure shadow casting & receiving on all meshes
   * 5. Extract embedded animation clips
   * 6. Optimise geometry (bounding volumes, normals)
   * 7. Apply scale & position transforms
   * 8. Validate the result
   *
   * @param path - URL or path to the GLB/GLTF file (e.g. `/models/cars/bmw.glb`)
   * @param options - Optional loading configuration
   * @throws Error when the file cannot be fetched or parsed
   */
  public async loadModel(
    path: string,
    options: ModelLoadingOptions = {}
  ): Promise<ModelResult> {
    const opts = this.resolveOptions(options);

    const gltf = await this.loadRawGLTF(path);
    const model = gltf.scene;

    // Apply material overrides before any other material processing
    if (opts.materialOverrides && Object.keys(opts.materialOverrides).length > 0) {
      this.applyMaterialOverrides(model, opts.materialOverrides);
    }

    // Core processing steps
    this.processMaterials(gltf);
    this.setupShadows(model, opts);

    const animations = opts.preserveAnimations
      ? this.extractAnimations(gltf)
      : [];

    this.optimizeModel(model);

    // Scale & position
    if (opts.scale !== 1) {
      model.scale.setScalar(opts.scale);
    }
    if (opts.position) {
      model.position.copy(opts.position);
    }

    // Collect unique materials
    const materials = this.collectMaterials(model);

    // Bounding box (after scale transform)
    const boundingBox = new THREE.Box3().setFromObject(model);

    // Vertex count
    const vertexCount = this.countVertices(model);

    // Validate
    const validation = this.validateModel(gltf, vertexCount);
    if (!validation.valid) {
      console.warn(`[GLBLoader] Model validation failed for "${path}":`, validation.reason);
    }
    if (validation.warnings.length > 0) {
      console.info(`[GLBLoader] Model warnings for "${path}":`, validation.warnings);
    }

    return { model, animations, materials, boundingBox, vertexCount };
  }

  /**
   * Validate a loaded GLTF scene and report structural issues.
   *
   * Checks:
   * - At least one Mesh is present
   * - At least one Material is present
   * - Vertex count is within the accepted 1k–50k range
   *
   * @param gltf   - The raw GLTF object returned by GLTFLoader
   * @param vertexCount - Pre-computed vertex count (avoids double traversal)
   */
  public validateModel(gltf: GLTF, vertexCount?: number): ValidationResult {
    const warnings: string[] = [];

    const count = vertexCount ?? this.countVertices(gltf.scene);

    // Structural checks
    let meshCount = 0;
    let materialCount = 0;

    gltf.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        meshCount++;

        if (!child.geometry || !child.geometry.attributes.position) {
          warnings.push(`Mesh "${child.name}" has no position attribute`);
        }

        const mats = Array.isArray(child.material) ? child.material : [child.material];
        materialCount += mats.filter((m) => m instanceof THREE.Material).length;
      }
    });

    if (meshCount === 0) {
      return {
        valid: false,
        reason: 'Model contains no meshes',
        warnings,
        vertexCount: count,
      };
    }

    if (materialCount === 0) {
      return {
        valid: false,
        reason: 'Model contains no materials',
        warnings,
        vertexCount: count,
      };
    }

    // Vertex-count range validation
    if (count < VERTEX_COUNT_MIN) {
      warnings.push(
        `Vertex count ${count} is below the recommended minimum (${VERTEX_COUNT_MIN})`
      );
    }
    if (count > VERTEX_COUNT_MAX) {
      warnings.push(
        `Vertex count ${count} exceeds the recommended maximum (${VERTEX_COUNT_MAX}) — ` +
        'consider LOD or geometry optimisation'
      );
    }

    return { valid: true, warnings, vertexCount: count };
  }

  /**
   * Optimise geometry within a loaded model group.
   *
   * - Computes bounding spheres and bounding boxes for frustum culling
   * - Ensures vertex normals are present (computes them when missing)
   *
   * @param group - The root THREE.Group to optimise in place
   * @returns The same group (mutated), for chaining convenience
   */
  public optimizeModel(group: THREE.Group): THREE.Group {
    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      const geo = child.geometry;
      if (!geo) return;

      geo.computeBoundingSphere();
      geo.computeBoundingBox();

      if (!geo.attributes.normal) {
        geo.computeVertexNormals();
      }
    });

    return group;
  }

  /**
   * Release internal Three.js resources held by this loader instance.
   * Call this when the loader is no longer needed to prevent GPU memory leaks.
   */
  public dispose(): void {
    this.dracoLoader.dispose();
  }

  // ─── Private helpers ─────────────────────────────────────────────────────────

  /** Merge caller options with sensible defaults. */
  private resolveOptions(options: ModelLoadingOptions): Required<ModelLoadingOptions> {
    return {
      preserveAnimations: options.preserveAnimations ?? true,
      materialOverrides: options.materialOverrides ?? {},
      scale: options.scale ?? 1,
      position: options.position ?? null as unknown as THREE.Vector3,
      castShadows: options.castShadows ?? true,
      receiveShadows: options.receiveShadows ?? true,
    };
  }

  /** Promisify the GLTFLoader callback API. */
  private loadRawGLTF(path: string): Promise<GLTF> {
    return new Promise<GLTF>((resolve, reject) => {
      this.gltfLoader.load(
        path,
        (gltf) => resolve(gltf),
        undefined,
        (error) => reject(new Error(`GLBLoader: failed to load "${path}" — ${String(error)}`))
      );
    });
  }

  /**
   * Preserve and enhance PBR material properties on every mesh in the scene.
   *
   * For `MeshStandardMaterial` and `MeshPhysicalMaterial` instances:
   * - Fills in sensible defaults without clobbering values set by the artist
   * - Ensures `envMapIntensity` is non-zero so environment reflections work
   * - Marks materials as needing an update
   */
  private processMaterials(gltf: GLTF): void {
    gltf.scene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];

      mats.forEach((mat) => {
        if (
          mat instanceof THREE.MeshStandardMaterial ||
          mat instanceof THREE.MeshPhysicalMaterial
        ) {
          // Preserve artist values — only fill gaps
          if (mat.metalness === undefined || isNaN(mat.metalness)) {
            mat.metalness = 0.1;
          }
          if (mat.roughness === undefined || isNaN(mat.roughness)) {
            mat.roughness = 0.5;
          }

          // Ensure environment-map reflections are active
          if (!mat.envMapIntensity || mat.envMapIntensity <= 0) {
            mat.envMapIntensity = 1.0;
          }

          mat.needsUpdate = true;
        }
      });
    });
  }

  /**
   * Enable or disable shadow casting / receiving on every mesh in the hierarchy.
   */
  private setupShadows(
    object: THREE.Object3D,
    opts: Required<ModelLoadingOptions>
  ): void {
    object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = opts.castShadows;
        child.receiveShadow = opts.receiveShadows;
      }
    });
  }

  /**
   * Extract all animation clips from the GLTF data.
   * Returns an empty array when the file contains no animations.
   */
  private extractAnimations(gltf: GLTF): THREE.AnimationClip[] {
    if (!gltf.animations || gltf.animations.length === 0) {
      return [];
    }

    console.log(
      `[GLBLoader] Extracted ${gltf.animations.length} animation clip(s):`,
      gltf.animations.map((a) => a.name)
    );

    return [...gltf.animations];
  }

  /**
   * Replace materials on meshes whose name matches a key in `overrides`.
   * Matching is case-insensitive and checks both the mesh name and the
   * original material name.
   */
  private applyMaterialOverrides(
    model: THREE.Group,
    overrides: Record<string, THREE.Material>
  ): void {
    const entries = Object.entries(overrides);
    if (entries.length === 0) return;

    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      for (const [key, replacement] of entries) {
        const keyLower = key.toLowerCase();
        const meshNameMatch = child.name.toLowerCase().includes(keyLower);

        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];

        const matNameMatch = mats.some(
          (m) => m?.name?.toLowerCase().includes(keyLower)
        );

        if (meshNameMatch || matNameMatch) {
          child.material = replacement;
          return; // Stop checking other overrides for this mesh
        }
      }
    });
  }

  /** Collect every unique material instance from the model hierarchy. */
  private collectMaterials(model: THREE.Group): THREE.Material[] {
    const seen = new Map<string, THREE.Material>();

    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];

      mats.forEach((mat) => {
        if (mat instanceof THREE.Material && !seen.has(mat.uuid)) {
          seen.set(mat.uuid, mat);
        }
      });
    });

    return Array.from(seen.values());
  }

  /** Count the total number of vertices across all meshes in the group. */
  private countVertices(object: THREE.Object3D): number {
    let count = 0;

    object.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry?.attributes.position) {
        count += child.geometry.attributes.position.count;
      }
    });

    return count;
  }
}
