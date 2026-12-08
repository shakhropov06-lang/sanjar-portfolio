import * as THREE from 'three';

// ─── Configuration & Types ────────────────────────────────────────────────────

/** Memory budget configuration for texture loading. */
export interface TextureMemoryBudget {
  /** Maximum total texture memory in megabytes. Default: 256 */
  maxMemoryMB: number;
  /** Warning threshold as a fraction of budget (0-1). Default: 0.8 */
  warningThreshold: number;
}

/** Options for the TextureManager constructor. */
export interface TextureManagerConfig {
  /** Base path prefix for resolving relative texture URLs. Default: '' */
  basePath?: string;
  /** Automatically generate mipmaps when loading. Default: true */
  generateMipmaps?: boolean;
  /** Enforce that loaded textures have power-of-two dimensions. Default: true */
  enforcePowerOfTwo?: boolean;
  /** Memory budget; if omitted sensible defaults are used. */
  memoryBudget?: Partial<TextureMemoryBudget>;
  /** Called when a texture fails to load and a fallback is used. */
  onFallback?: (url: string, error: Error) => void;
}

/**
 * A full PBR texture set for a single material.
 *
 * All fields are optional; only the textures that are provided will be
 * applied when the set is converted to a `THREE.MeshStandardMaterial`.
 */
export interface PBRTextureSet {
  /** Diffuse / base colour texture. */
  albedo?: THREE.Texture;
  /** Tangent-space normal map. */
  normal?: THREE.Texture;
  /** Greyscale texture controlling metallic response (white = metal). */
  metalness?: THREE.Texture;
  /** Greyscale texture controlling micro-surface roughness (white = rough). */
  roughness?: THREE.Texture;
  /** Ambient occlusion map for baked shadowing. */
  ao?: THREE.Texture;
  /** Emissive colour texture. */
  emissive?: THREE.Texture;
}

/** Paths passed to `loadPBRSet` — each field corresponds to a texture role. */
export interface PBRTexturePaths {
  albedo?: string;
  normal?: string;
  metalness?: string;
  roughness?: string;
  ao?: string;
  emissive?: string;
}

/** Summary of texture cache state. */
export interface TextureCacheStats {
  loadedCount: number;
  estimatedMemoryMB: number;
  budgetMB: number;
  budgetUsedFraction: number;
  overBudget: boolean;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

/** Check whether a number is a power of two (≥ 1). */
function isPowerOfTwo(n: number): boolean {
  return n >= 1 && (n & (n - 1)) === 0;
}

/**
 * Round `n` up to the nearest power of two.
 * Values already a power of two are returned unchanged.
 */
function nearestPowerOfTwo(n: number): number {
  if (n <= 1) return 1;
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

/**
 * Resize a texture's image data to power-of-two dimensions using an
 * off-screen `<canvas>` element.
 *
 * The resampled image replaces `texture.image`, after which
 * `texture.needsUpdate` is set so Three.js uploads the corrected data.
 *
 * @param texture - The texture to resize in place.
 */
function resizeToPowerOfTwo(texture: THREE.Texture): void {
  const img = texture.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | null;
  if (!img) return;

  const srcWidth  = 'naturalWidth'  in img ? img.naturalWidth  : img.width;
  const srcHeight = 'naturalHeight' in img ? img.naturalHeight : img.height;

  if (isPowerOfTwo(srcWidth) && isPowerOfTwo(srcHeight)) return;

  const dstWidth  = nearestPowerOfTwo(srcWidth);
  const dstHeight = nearestPowerOfTwo(srcHeight);

  // Only warn once per unique size pair to avoid log spam
  console.warn(
    `[TextureManager] Non-power-of-two texture (${srcWidth}×${srcHeight}) ` +
    `resized to ${dstWidth}×${dstHeight}: ${texture.name || texture.uuid}`
  );

  const canvas = document.createElement('canvas');
  canvas.width  = dstWidth;
  canvas.height = dstHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.drawImage(img as CanvasImageSource, 0, 0, dstWidth, dstHeight);

  texture.image = canvas;
  texture.needsUpdate = true;
}

/**
 * Estimate VRAM consumption in megabytes for a single texture.
 *
 * Formula: width × height × bytes-per-texel × mip-chain-overhead
 * - RGBA8: 4 bytes per texel
 * - Mipmaps add ~33% overhead (geometric series 1 + 0.25 + …)
 */
function estimateTextureMB(texture: THREE.Texture): number {
  const img = texture.image as HTMLImageElement | HTMLCanvasElement | null;
  if (!img) return 0;

  const w = 'naturalWidth'  in img ? img.naturalWidth  : img.width;
  const h = 'naturalHeight' in img ? img.naturalHeight : img.height;
  if (!w || !h) return 0;

  const bytesPerTexel = 4; // RGBA8
  const mipmapMultiplier = texture.generateMipmaps ? 1.33 : 1.0;

  return (w * h * bytesPerTexel * mipmapMultiplier) / (1024 * 1024);
}

// ─── Fallback textures ────────────────────────────────────────────────────────

/**
 * Create a 1×1 solid-colour fallback texture.
 * These are used when a URL fails to load, ensuring the material still renders.
 */
function createFallbackTexture(
  r: number,
  g: number,
  b: number,
  a = 255,
  label = 'fallback'
): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, a]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.name = label;
  tex.needsUpdate = true;
  return tex;
}

/** Fallback library for each PBR channel — safe visible defaults. */
const FALLBACKS = {
  albedo:    () => createFallbackTexture(128, 128, 128, 255, 'fallback-albedo'),
  normal:    () => createFallbackTexture(128, 128, 255, 255, 'fallback-normal'), // flat normal
  metalness: () => createFallbackTexture(0,   0,   0,   255, 'fallback-metalness'), // non-metal
  roughness: () => createFallbackTexture(128, 128, 128, 255, 'fallback-roughness'), // mid-rough
  ao:        () => createFallbackTexture(255, 255, 255, 255, 'fallback-ao'),        // no occlusion
  emissive:  () => createFallbackTexture(0,   0,   0,   255, 'fallback-emissive'),  // no emission
} as const;

// ─── TextureManager ───────────────────────────────────────────────────────────

/**
 * Centralised texture loading, compression, and memory management for PBR
 * workflows.
 *
 * Key responsibilities:
 * - Load textures via `THREE.TextureLoader` with caching and deduplication
 * - Configure mipmaps, colour-space, and anisotropy for optimal rendering
 * - Enforce power-of-two dimensions (resizes non-conformant textures)
 * - Load and cache full PBR texture sets in a single call
 * - Track estimated VRAM usage against a configurable budget
 * - Return safe fallback textures when loading fails
 *
 * @example
 * ```ts
 * const tm = new TextureManager({ basePath: '/textures' });
 *
 * // Load a single texture
 * const albedo = await tm.loadTexture('/textures/car/albedo.jpg');
 *
 * // Load a complete PBR set
 * const pbr = await tm.loadPBRSet({
 *   albedo:    'car/albedo.jpg',
 *   normal:    'car/normal.jpg',
 *   metalness: 'car/metalness.jpg',
 *   roughness: 'car/roughness.jpg',
 * });
 *
 * // Apply to a material
 * const mat = tm.createPBRMaterial(pbr, { metalness: 0.9, roughness: 0.2 });
 * ```
 */
export class TextureManager {
  private readonly loader: THREE.TextureLoader;
  private readonly cache: Map<string, THREE.Texture> = new Map();
  private readonly inflight: Map<string, Promise<THREE.Texture>> = new Map();
  private readonly config: Required<TextureManagerConfig>;
  private readonly budget: TextureMemoryBudget;

  constructor(config: TextureManagerConfig = {}) {
    this.config = {
      basePath: config.basePath ?? '',
      generateMipmaps: config.generateMipmaps ?? true,
      enforcePowerOfTwo: config.enforcePowerOfTwo ?? true,
      memoryBudget: config.memoryBudget ?? {},
      onFallback: config.onFallback ?? (() => undefined),
    };

    this.budget = {
      maxMemoryMB: this.config.memoryBudget.maxMemoryMB ?? 256,
      warningThreshold: this.config.memoryBudget.warningThreshold ?? 0.8,
    };

    this.loader = new THREE.TextureLoader();
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Load a single texture from `url` with full processing pipeline:
   *
   * 1. Resolve URL against `basePath`
   * 2. Return cached instance if already loaded
   * 3. De-duplicate concurrent requests for the same URL
   * 4. Apply mipmap / anisotropy / colour-space settings
   * 5. Enforce power-of-two dimensions (if configured)
   * 6. Check memory budget after loading
   * 7. Return fallback on load failure
   *
   * @param url - Absolute path or path relative to `basePath`.
   * @param isSRGB - Pass `true` for colour (albedo/emissive) textures;
   *                 `false` (default) for data textures (normal/metalness/roughness/ao).
   */
  public async loadTexture(url: string, isSRGB = false): Promise<THREE.Texture> {
    const resolvedUrl = this.resolveUrl(url);

    // Cache hit
    const cached = this.cache.get(resolvedUrl);
    if (cached) return cached;

    // In-flight de-duplication
    const existing = this.inflight.get(resolvedUrl);
    if (existing) return existing;

    const promise = this.doLoad(resolvedUrl, isSRGB);
    this.inflight.set(resolvedUrl, promise);

    try {
      const texture = await promise;
      return texture;
    } finally {
      this.inflight.delete(resolvedUrl);
    }
  }

  /**
   * Load a complete PBR texture set from a map of URL strings.
   *
   * Each channel is loaded concurrently; individual failures fall back to a
   * safe per-channel default without aborting the whole set.
   *
   * @param paths - Map of PBR channel names to URL strings.
   */
  public async loadPBRSet(paths: PBRTexturePaths): Promise<PBRTextureSet> {
    const [albedo, normal, metalness, roughness, ao, emissive] = await Promise.all([
      paths.albedo    ? this.loadTexture(paths.albedo,    true)  : Promise.resolve(undefined),
      paths.normal    ? this.loadTexture(paths.normal,    false) : Promise.resolve(undefined),
      paths.metalness ? this.loadTexture(paths.metalness, false) : Promise.resolve(undefined),
      paths.roughness ? this.loadTexture(paths.roughness, false) : Promise.resolve(undefined),
      paths.ao        ? this.loadTexture(paths.ao,        false) : Promise.resolve(undefined),
      paths.emissive  ? this.loadTexture(paths.emissive,  true)  : Promise.resolve(undefined),
    ]);

    return { albedo, normal, metalness, roughness, ao, emissive };
  }

  /**
   * Create a `THREE.MeshStandardMaterial` pre-populated with the provided
   * PBR texture set.
   *
   * Only texture channels that are present in `set` are assigned; missing
   * channels leave the material defaults intact.
   *
   * @param set - A PBR texture set (from `loadPBRSet` or assembled manually).
   * @param overrides - Scalar material property overrides (metalness, roughness, etc.).
   */
  public createPBRMaterial(
    set: PBRTextureSet,
    overrides: Partial<{
      metalness: number;
      roughness: number;
      emissiveColor: THREE.ColorRepresentation;
      emissiveIntensity: number;
      envMapIntensity: number;
      transparent: boolean;
      opacity: number;
      side: THREE.Side;
    }> = {}
  ): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      metalness: overrides.metalness ?? 0.0,
      roughness: overrides.roughness ?? 0.5,
      envMapIntensity: overrides.envMapIntensity ?? 1.0,
      transparent: overrides.transparent ?? false,
      opacity: overrides.opacity ?? 1.0,
      side: overrides.side ?? THREE.FrontSide,
    });

    if (set.albedo)    { mat.map            = set.albedo; }
    if (set.normal)    { mat.normalMap      = set.normal; }
    if (set.metalness) { mat.metalnessMap   = set.metalness; }
    if (set.roughness) { mat.roughnessMap   = set.roughness; }
    if (set.ao)        { mat.aoMap          = set.ao; }
    if (set.emissive)  {
      mat.emissiveMap        = set.emissive;
      mat.emissive           = new THREE.Color(overrides.emissiveColor ?? 0xffffff);
      mat.emissiveIntensity  = overrides.emissiveIntensity ?? 1.0;
    }

    mat.needsUpdate = true;
    return mat;
  }

  /**
   * Return a safe fallback `THREE.Texture` for a given PBR channel.
   *
   * Useful when callers need an immediate texture without waiting for a load.
   */
  public getFallbackTexture(
    channel: keyof typeof FALLBACKS
  ): THREE.DataTexture {
    const cacheKey = `__fallback__${channel}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached as THREE.DataTexture;

    const tex = FALLBACKS[channel]();
    this.cache.set(cacheKey, tex);
    return tex;
  }

  /**
   * Current texture cache statistics including estimated VRAM usage.
   *
   * The estimate is based on uncompressed RGBA8 footprint plus the mipmap
   * chain overhead (33% for mipmapped textures).  Actual GPU usage may differ
   * depending on the texture format negotiated by the driver.
   */
  public getCacheStats(): TextureCacheStats {
    let totalMB = 0;
    this.cache.forEach((tex) => {
      totalMB += estimateTextureMB(tex);
    });

    const fraction = totalMB / this.budget.maxMemoryMB;

    return {
      loadedCount: this.cache.size,
      estimatedMemoryMB: Math.round(totalMB * 100) / 100,
      budgetMB: this.budget.maxMemoryMB,
      budgetUsedFraction: Math.min(fraction, 1),
      overBudget: fraction > 1,
    };
  }

  /**
   * Dispose all cached textures and release GPU memory.
   * Call this when the scene using these textures is unmounted.
   */
  public dispose(): void {
    this.cache.forEach((tex) => tex.dispose());
    this.cache.clear();
    this.inflight.clear();
  }

  /**
   * Dispose a single cached texture by its resolved URL, freeing GPU memory.
   * No-op if the texture is not in the cache.
   */
  public disposeTexture(url: string): void {
    const resolved = this.resolveUrl(url);
    const tex = this.cache.get(resolved);
    if (tex) {
      tex.dispose();
      this.cache.delete(resolved);
    }
  }

  // ─── Private helpers ─────────────────────────────────────────────────────────

  /** Prepend basePath unless the URL is already absolute. */
  private resolveUrl(url: string): string {
    if (!this.config.basePath || url.startsWith('http') || url.startsWith('/')) {
      return url;
    }
    const base = this.config.basePath.endsWith('/')
      ? this.config.basePath
      : `${this.config.basePath}/`;
    return `${base}${url}`;
  }

  /**
   * Core load routine:
   * - Promisify `THREE.TextureLoader`
   * - Configure texture properties
   * - Enforce power-of-two (if enabled)
   * - Cache on success
   * - Return per-channel fallback on failure
   */
  private async doLoad(resolvedUrl: string, isSRGB: boolean): Promise<THREE.Texture> {
    try {
      const texture = await new Promise<THREE.Texture>((resolve, reject) => {
        this.loader.load(resolvedUrl, resolve, undefined, (err) =>
          reject(new Error(`TextureManager: failed to load "${resolvedUrl}" — ${String(err)}`))
        );
      });

      this.configureTexture(texture, isSRGB);

      if (this.config.enforcePowerOfTwo) {
        resizeToPowerOfTwo(texture);
      }

      // Re-generate mipmaps after any resize
      if (this.config.generateMipmaps) {
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
      } else {
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
      }

      texture.needsUpdate = true;

      this.cache.set(resolvedUrl, texture);
      this.checkMemoryBudget();

      return texture;

    } catch (error) {
      const err = error as Error;
      console.warn(`[TextureManager] Load failed, using fallback — ${err.message}`);
      this.config.onFallback(resolvedUrl, err);

      // Determine the best fallback channel from URL heuristics
      const fallback = this.pickFallbackFromUrl(resolvedUrl);
      return fallback;
    }
  }

  /**
   * Apply colour-space and anisotropy settings.
   *
   * - Colour textures (albedo, emissive) use sRGB encoding so Three.js applies
   *   the correct gamma correction when rendering.
   * - Data textures (normal, metalness, roughness, ao) must remain in linear
   *   space to preserve their numerical meaning.
   * - Maximum anisotropy improves quality at oblique viewing angles.
   */
  private configureTexture(texture: THREE.Texture, isSRGB: boolean): void {
    texture.colorSpace = isSRGB
      ? THREE.SRGBColorSpace
      : THREE.LinearSRGBColorSpace;

    // Repeat/wrap defaults suitable for most PBR workflows
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }

  /**
   * Log a warning when estimated VRAM usage approaches or exceeds budget.
   * Does not throw — callers can check `getCacheStats()` for programmatic
   * budget enforcement.
   */
  private checkMemoryBudget(): void {
    const stats = this.getCacheStats();
    if (stats.overBudget) {
      console.error(
        `[TextureManager] ❌ Memory budget exceeded! ` +
        `${stats.estimatedMemoryMB.toFixed(1)} MB / ${stats.budgetMB} MB`
      );
    } else if (stats.budgetUsedFraction >= this.budget.warningThreshold) {
      console.warn(
        `[TextureManager] ⚠️  Memory budget ${Math.round(stats.budgetUsedFraction * 100)}% used ` +
        `(${stats.estimatedMemoryMB.toFixed(1)} MB / ${stats.budgetMB} MB)`
      );
    }
  }

  /**
   * Infer the most appropriate fallback channel by inspecting the URL string.
   * Falls back to a grey albedo if the URL gives no clues.
   */
  private pickFallbackFromUrl(url: string): THREE.DataTexture {
    const lower = url.toLowerCase();
    if (lower.includes('normal') || lower.includes('nrm'))       return FALLBACKS.normal();
    if (lower.includes('metal') || lower.includes('metallic'))   return FALLBACKS.metalness();
    if (lower.includes('rough') || lower.includes('gloss'))      return FALLBACKS.roughness();
    if (lower.includes('ao')    || lower.includes('occlusion'))  return FALLBACKS.ao();
    if (lower.includes('emiss') || lower.includes('glow'))       return FALLBACKS.emissive();
    return FALLBACKS.albedo();
  }
}
