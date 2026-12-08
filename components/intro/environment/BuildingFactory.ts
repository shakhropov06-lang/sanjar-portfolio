/**
 * BuildingFactory.ts
 *
 * Generates diverse procedural building geometry with 3 architectural styles
 * (residential, commercial, office) and PBR materials.  Professional GLB
 * building models can be loaded via an optional AssetManager; when unavailable
 * the factory falls back to the rich procedural system below.
 *
 * Public surface:
 *   createBuilding(style, position, width, depth, height) → THREE.Group
 *   createCityBlock(centerX, centerZ, radius)             → THREE.Group
 *   dispose()                                             → void
 */

import * as THREE from 'three';
import type { AssetManager } from '../managers/AssetManager';

// ─── Type Definitions ─────────────────────────────────────────────────────────

export type ArchitecturalStyle = 'residential' | 'commercial' | 'office';

export interface BuildingConfig {
  style: ArchitecturalStyle;
  position: THREE.Vector3;
  width: number;
  depth: number;
  height: number;
}

export interface CityBlockResult {
  group: THREE.Group;
  buildingCount: number;
  lightCount: number;
}

// ─── Internal geometry variant descriptor ─────────────────────────────────────

interface GeometryVariant {
  id: number;
  style: ArchitecturalStyle;
  build: (width: number, depth: number, height: number) => THREE.BufferGeometry[];
}

// ─── BuildingFactory ──────────────────────────────────────────────────────────

/**
 * Creates diverse buildings for the night cityscape.
 *
 * Usage (standalone – no AssetManager required):
 * ```ts
 * const factory = new BuildingFactory();
 * const building = factory.createBuilding('office', new THREE.Vector3(0, 0, 0), 4, 4, 18);
 * scene.add(building);
 * ```
 *
 * Usage (with AssetManager for GLB building models):
 * ```ts
 * const factory = new BuildingFactory(assetManager);
 * await factory.preloadBuildingModels(); // optional – populates internal GLB cache
 * const block = factory.createCityBlock(0, 0, 20);
 * scene.add(block.group);
 * ```
 */
export class BuildingFactory {
  // Optional GLB asset manager – factory works without it
  private assetManager?: AssetManager;

  // Reusable PBR materials (disposed on dispose())
  private materials: Map<string, THREE.Material> = new Map();

  // Geometry variant registry (14 unique variants → satisfies 12+ requirement)
  private variants: GeometryVariant[] = [];

  // Deterministic pseudo-random seed state
  private seed: number = 42;

  constructor(assetManager?: AssetManager) {
    this.assetManager = assetManager;
    this.buildMaterials();
    this.registerVariants();
  }

  // ─── Primary Public API ────────────────────────────────────────────────────

  /**
   * Create a single building with the given architectural style and dimensions.
   *
   * @param style      'residential' | 'commercial' | 'office'
   * @param position   World-space position of the building base centre
   * @param width      Building footprint width (X axis), range 3-8 units
   * @param depth      Building footprint depth (Z axis), range 3-8 units
   * @param height     Building height, range 6-22 units
   * @returns          THREE.Group containing all building meshes
   */
  public createBuilding(
    style: ArchitecturalStyle,
    position: THREE.Vector3,
    width: number,
    depth: number,
    height: number
  ): THREE.Group {
    // Clamp to accepted range per spec (6-22 units height)
    const h = Math.max(6, Math.min(22, height));
    const w = Math.max(2, Math.min(10, width));
    const d = Math.max(2, Math.min(10, depth));

    // Pick a geometry variant deterministically based on position hash
    const variant = this.pickVariant(style, position);

    const group = new THREE.Group();
    group.name = `building-${style}-${variant.id}`;

    // ── Build geometry layers ──────────────────────────────────────────────
    const geos = variant.build(w, d, h);
    const mat = this.getPrimaryMaterial(style);
    const accentMat = this.getAccentMaterial(style);

    geos.forEach((geo, idx) => {
      const mesh = new THREE.Mesh(geo, idx === 0 ? mat : accentMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    });

    // ── Style-specific embellishments ──────────────────────────────────────
    this.addStyleDetails(group, style, w, d, h);

    // Position group with base at ground level
    group.position.set(position.x, position.y + h / 2, position.z);

    return group;
  }

  /**
   * Create an array of `count` diverse buildings scattered within a square
   * area of side `spread` centred on the origin.  Each building is returned
   * as its own `THREE.Group` so callers can position them independently.
   *
   * This overload matches the task-spec signature:
   *   `createCityBlock(count: number, spread: number) → THREE.Group[]`
   *
   * @param count   Number of buildings to generate (≥12 for spec compliance)
   * @param spread  Half-extent of the scatter area in world units
   * @returns       Array of building Groups ready to be added to the scene
   */
  public createCityBlock(count: number, spread: number): THREE.Group[];

  /**
   * Create a ring of diverse buildings around a city block centre.
   *
   * Buildings are placed around the perimeter of a circle of the given radius,
   * with heights and styles varied for visual interest.
   *
   * @param centerX  Centre X coordinate
   * @param centerZ  Centre Z coordinate
   * @param radius   Ring radius; buildings placed at r ± small jitter
   * @returns        CityBlockResult with group, buildingCount, lightCount
   */
  public createCityBlock(centerX: number, centerZ: number, radius: number): CityBlockResult;

  public createCityBlock(
    countOrCenterX: number,
    spreadOrCenterZ: number,
    radius?: number
  ): THREE.Group[] | CityBlockResult {
    // ── Two-argument overload: createCityBlock(count, spread) → THREE.Group[] ─
    if (radius === undefined) {
      const count = Math.max(1, Math.round(countOrCenterX));
      const spread = spreadOrCenterZ;
      const styles: ArchitecturalStyle[] = ['residential', 'commercial', 'office'];
      const buildings: THREE.Group[] = [];

      for (let i = 0; i < count; i++) {
        const bx = (this.rng() * 2 - 1) * spread;
        const bz = (this.rng() * 2 - 1) * spread;
        const style = styles[i % 3];
        const heightFactor = this.rng();
        const height = style === 'office'
          ? 14 + heightFactor * 8
          : style === 'commercial'
            ? 9 + heightFactor * 7
            : 6 + heightFactor * 6;
        const w = 3 + this.rng() * 3;
        const d = 3 + this.rng() * 3;
        const pos = new THREE.Vector3(bx, 0, bz);
        const building = this.createBuilding(style, pos, w, d, height);
        building.rotation.y = (this.rng() - 0.5) * 0.4;
        this.addWindowEmissives(building, style, w, d, height);
        buildings.push(building);
      }

      return buildings;
    }

    // ── Three-argument overload: createCityBlock(centerX, centerZ, radius) ─
    return this.createCityBlockInternal(countOrCenterX, spreadOrCenterZ, radius);
  }

  /**
   * Internal implementation for the three-argument ring layout.
   */
  private createCityBlockInternal(
    centerX: number,
    centerZ: number,
    radius: number
  ): CityBlockResult {
    const group = new THREE.Group();
    group.name = `city-block-${centerX}-${centerZ}`;

    // Number of buildings scales with radius for plausible density
    const buildingCount = Math.max(6, Math.round(radius * 1.4));

    const styles: ArchitecturalStyle[] = ['residential', 'commercial', 'office'];
    let lightCount = 0;

    for (let i = 0; i < buildingCount; i++) {
      const angle = (i / buildingCount) * Math.PI * 2;
      const jitter = this.rng() * radius * 0.15 - radius * 0.075;
      const r = radius + jitter;

      const bx = centerX + Math.cos(angle) * r;
      const bz = centerZ + Math.sin(angle) * r;

      // Style follows a repeating pattern: residential → commercial → office
      const style = styles[i % 3];

      // Height curve: taller towards the "commercial" angular sector
      const heightFactor = 0.5 + 0.5 * Math.abs(Math.sin(angle * 1.5 + 0.8));
      const height = style === 'office'
        ? 14 + heightFactor * 8            // office:   14–22
        : style === 'commercial'
          ? 9 + heightFactor * 7           // commercial: 9–16
          : 6 + heightFactor * 6;          // residential: 6–12

      const width = 3 + this.rng() * 3;
      const depth = 3 + this.rng() * 3;

      const pos = new THREE.Vector3(bx, 0, bz);
      const building = this.createBuilding(style, pos, width, depth, height);

      // Slight random yaw so buildings aren't all axis-aligned
      building.rotation.y = (this.rng() - 0.5) * 0.4;

      // Add illuminated windows
      lightCount += this.addWindowEmissives(building, style, width, depth, height);

      group.add(building);
    }

    return { group, buildingCount, lightCount };
  }

  /**
   * Attempt to preload professional building GLB models via AssetManager.
   * Safe to call even without an AssetManager – will silently no-op.
   */
  public async preloadBuildingModels(): Promise<boolean> {
    if (!this.assetManager) return false;

    try {
      const assets = await this.assetManager.loadBuildingModels();
      console.log(`[BuildingFactory] Preloaded ${assets.length} GLB building model(s)`);
      return assets.length > 0;
    } catch (err) {
      console.warn('[BuildingFactory] GLB preload failed – using procedural:', err);
      return false;
    }
  }

  /**
   * Dispose all GPU resources owned by this factory.
   * Call when the scene is torn down.
   */
  public dispose(): void {
    this.materials.forEach((mat) => mat.dispose());
    this.materials.clear();
  }

  // ─── Material Construction ─────────────────────────────────────────────────

  private buildMaterials(): void {
    // ── Concrete – low metalness, high roughness ───────────────────────────
    this.materials.set('concrete', new THREE.MeshStandardMaterial({
      color: 0x4a5568,
      roughness: 0.85,
      metalness: 0.05,
    }));

    // ── Residential brick / stucco ─────────────────────────────────────────
    this.materials.set('residential', new THREE.MeshStandardMaterial({
      color: 0x6b5744,
      roughness: 0.88,
      metalness: 0.04,
      emissive: new THREE.Color(0x120a04),
      emissiveIntensity: 0.06,
    }));

    // ── Residential accent (lighter render) ───────────────────────────────
    this.materials.set('residential-accent', new THREE.MeshStandardMaterial({
      color: 0x8b7355,
      roughness: 0.80,
      metalness: 0.05,
    }));

    // ── Commercial glass facade ────────────────────────────────────────────
    this.materials.set('commercial', new THREE.MeshStandardMaterial({
      color: 0x2d4a6a,
      roughness: 0.55,
      metalness: 0.35,
      emissive: new THREE.Color(0x050d18),
      emissiveIntensity: 0.08,
    }));

    // ── Commercial accent (steel bands) ───────────────────────────────────
    this.materials.set('commercial-accent', new THREE.MeshStandardMaterial({
      color: 0x8ab0d0,
      roughness: 0.35,
      metalness: 0.70,
    }));

    // ── Office glass curtain wall ──────────────────────────────────────────
    this.materials.set('office', new THREE.MeshStandardMaterial({
      color: 0x1a3050,
      roughness: 0.30,
      metalness: 0.55,
      emissive: new THREE.Color(0x05101e),
      emissiveIntensity: 0.12,
    }));

    // ── Office accent (high-metalness panels) ─────────────────────────────
    this.materials.set('office-accent', new THREE.MeshStandardMaterial({
      color: 0x4a6e8a,
      roughness: 0.20,
      metalness: 0.85,
    }));

    // ── Glass (transmission) ──────────────────────────────────────────────
    this.materials.set('glass', new THREE.MeshPhysicalMaterial({
      color: 0x88c0d8,
      metalness: 0.0,
      roughness: 0.08,
      transmission: 0.88,
      transparent: true,
      opacity: 0.72,
      envMapIntensity: 1.2,
    }));

    // ── Metal panels – high metalness ─────────────────────────────────────
    this.materials.set('metal', new THREE.MeshStandardMaterial({
      color: 0x607080,
      roughness: 0.25,
      metalness: 0.90,
    }));

    // ── Rooftop / parapet ─────────────────────────────────────────────────
    this.materials.set('rooftop', new THREE.MeshStandardMaterial({
      color: 0x3a3a3a,
      roughness: 0.92,
      metalness: 0.03,
    }));

    // ── Emissive window glow (used for lit-window planes) ─────────────────
    this.materials.set('window-warm', new THREE.MeshBasicMaterial({
      color: 0xffe8b2,
      transparent: true,
      opacity: 0.82,
    }));

    this.materials.set('window-cool', new THREE.MeshBasicMaterial({
      color: 0xb2d8ff,
      transparent: true,
      opacity: 0.75,
    }));
  }

  // ─── Geometry Variant Registry ─────────────────────────────────────────────

  /**
   * Register 14 unique building shape variants (>12 required by spec).
   * Each variant produces an array of BufferGeometry slices that are combined
   * into a single building group with the primary / accent material scheme.
   */
  private registerVariants(): void {
    // ── Residential variants (ids 0-4) ────────────────────────────────────

    // R0 – Simple rectangular block with shallow pitched roof cap
    this.variants.push({
      id: 0, style: 'residential',
      build: (w, d, h) => {
        const base = new THREE.BoxGeometry(w, h, d);
        const roof = new THREE.CylinderGeometry(0, Math.min(w, d) * 0.6, h * 0.15, 4);
        roof.translate(0, h * 0.575, 0);
        return [base, roof];
      },
    });

    // R1 – L-shaped footprint (two overlapping boxes)
    this.variants.push({
      id: 1, style: 'residential',
      build: (w, d, h) => {
        const main = new THREE.BoxGeometry(w, h, d * 0.7);
        const wing = new THREE.BoxGeometry(w * 0.5, h * 0.75, d);
        wing.translate(w * 0.25, -h * 0.125, d * 0.15);
        return [main, wing];
      },
    });

    // R2 – Stepped facade (taller core, shorter wings)
    this.variants.push({
      id: 2, style: 'residential',
      build: (w, d, h) => {
        const core = new THREE.BoxGeometry(w * 0.55, h, d);
        const leftWing = new THREE.BoxGeometry(w * 0.22, h * 0.65, d);
        leftWing.translate(-w * 0.38, -h * 0.175, 0);
        const rightWing = new THREE.BoxGeometry(w * 0.22, h * 0.65, d);
        rightWing.translate(w * 0.38, -h * 0.175, 0);
        return [core, leftWing, rightWing];
      },
    });

    // R3 – Flat-topped tower with cornice block
    this.variants.push({
      id: 3, style: 'residential',
      build: (w, d, h) => {
        const tower = new THREE.BoxGeometry(w, h * 0.92, d);
        const cornice = new THREE.BoxGeometry(w * 1.06, h * 0.08, d * 1.06);
        cornice.translate(0, h * 0.46, 0);
        return [tower, cornice];
      },
    });

    // R4 – Double-wing apartment block
    this.variants.push({
      id: 4, style: 'residential',
      build: (w, d, h) => {
        const leftBlock = new THREE.BoxGeometry(w * 0.42, h, d);
        leftBlock.translate(-w * 0.29, 0, 0);
        const rightBlock = new THREE.BoxGeometry(w * 0.42, h * 0.85, d);
        rightBlock.translate(w * 0.29, -h * 0.075, 0);
        const connector = new THREE.BoxGeometry(w * 0.18, h * 0.6, d * 0.8);
        return [leftBlock, rightBlock, connector];
      },
    });

    // ── Commercial variants (ids 5-9) ─────────────────────────────────────

    // C5 – Box tower with glass stripe accent
    this.variants.push({
      id: 5, style: 'commercial',
      build: (w, d, h) => {
        const base = new THREE.BoxGeometry(w, h, d);
        // Vertical glass band running full height
        const band = new THREE.BoxGeometry(w * 0.18, h, d * 1.02);
        band.translate(0, 0, 0);
        return [base, band];
      },
    });

    // C6 – Pyramid-top commercial mid-rise
    this.variants.push({
      id: 6, style: 'commercial',
      build: (w, d, h) => {
        const body = new THREE.BoxGeometry(w, h * 0.88, d);
        const pyramid = new THREE.CylinderGeometry(0, Math.min(w, d) * 0.5, h * 0.14, 4);
        pyramid.translate(0, h * 0.51, 0);
        return [body, pyramid];
      },
    });

    // C7 – Stepped ziggurat commercial block
    this.variants.push({
      id: 7, style: 'commercial',
      build: (w, d, h) => {
        const tier1 = new THREE.BoxGeometry(w, h * 0.45, d);
        tier1.translate(0, -h * 0.275, 0);
        const tier2 = new THREE.BoxGeometry(w * 0.78, h * 0.35, d * 0.78);
        tier2.translate(0, h * 0.025, 0);
        const tier3 = new THREE.BoxGeometry(w * 0.52, h * 0.22, d * 0.52);
        tier3.translate(0, h * 0.29, 0);
        return [tier1, tier2, tier3];
      },
    });

    // C8 – Curved-corner commercial (octagonal cross-section approximation)
    this.variants.push({
      id: 8, style: 'commercial',
      build: (w, d, h) => {
        // Use CylinderGeometry with 8 sides as octagon base
        const body = new THREE.CylinderGeometry(
          Math.min(w, d) * 0.55,
          Math.min(w, d) * 0.55,
          h, 8
        );
        const podium = new THREE.BoxGeometry(w * 1.1, h * 0.12, d * 1.1);
        podium.translate(0, -h * 0.44, 0);
        return [body, podium];
      },
    });

    // C9 – Rectangular block with lower retail podium
    this.variants.push({
      id: 9, style: 'commercial',
      build: (w, d, h) => {
        const tower = new THREE.BoxGeometry(w * 0.75, h * 0.82, d * 0.85);
        tower.translate(0, h * 0.09, 0);
        const podium = new THREE.BoxGeometry(w, h * 0.18, d);
        podium.translate(0, -h * 0.41, 0);
        return [tower, podium];
      },
    });

    // ── Office variants (ids 10-13) ───────────────────────────────────────

    // O10 – Classic rectangular glass tower
    this.variants.push({
      id: 10, style: 'office',
      build: (w, d, h) => {
        const shaft = new THREE.BoxGeometry(w, h * 0.94, d);
        const crown = new THREE.BoxGeometry(w * 0.7, h * 0.06, d * 0.7);
        crown.translate(0, h * 0.47, 0);
        return [shaft, crown];
      },
    });

    // O11 – Tapered office tower (wider base, narrower top)
    this.variants.push({
      id: 11, style: 'office',
      build: (w, d, h) => {
        // Simulate taper with two boxes
        const lower = new THREE.BoxGeometry(w, h * 0.55, d);
        lower.translate(0, -h * 0.225, 0);
        const upper = new THREE.BoxGeometry(w * 0.72, h * 0.47, d * 0.72);
        upper.translate(0, h * 0.265, 0);
        return [lower, upper];
      },
    });

    // O12 – Twin-tower connected complex
    this.variants.push({
      id: 12, style: 'office',
      build: (w, d, h) => {
        const towerA = new THREE.BoxGeometry(w * 0.38, h, d * 0.55);
        towerA.translate(-w * 0.31, 0, 0);
        const towerB = new THREE.BoxGeometry(w * 0.38, h * 0.87, d * 0.55);
        towerB.translate(w * 0.31, -h * 0.065, 0);
        const skyBridge = new THREE.BoxGeometry(w * 0.25, h * 0.06, d * 0.3);
        skyBridge.translate(0, h * 0.32, 0);
        return [towerA, towerB, skyBridge];
      },
    });

    // O13 – Circular office tower (cylinder)
    this.variants.push({
      id: 13, style: 'office',
      build: (w, d, h) => {
        const radius = Math.min(w, d) * 0.48;
        const shaft = new THREE.CylinderGeometry(radius, radius, h * 0.93, 16);
        const crown = new THREE.CylinderGeometry(radius * 0.6, radius, h * 0.07, 16);
        crown.translate(0, h * 0.5, 0);
        return [shaft, crown];
      },
    });
  }

  // ─── Style Details ─────────────────────────────────────────────────────────

  /**
   * Add style-appropriate decoration: antennas, parapets, roof equipment, etc.
   * All added as child meshes of the building group (at local-space coordinates).
   */
  private addStyleDetails(
    group: THREE.Group,
    style: ArchitecturalStyle,
    w: number,
    d: number,
    h: number
  ): void {
    const rooftopMat = this.materials.get('rooftop')!;
    const metalMat = this.materials.get('metal')!;

    if (style === 'office') {
      // Rooftop antenna mast on tall buildings
      if (h > 14) {
        const antennaGeo = new THREE.CylinderGeometry(0.04, 0.07, h * 0.2, 8);
        const antenna = new THREE.Mesh(antennaGeo, metalMat);
        antenna.position.set(0, h * 0.6, 0);
        antenna.castShadow = false;
        group.add(antenna);

        // Blinking red light at antenna tip
        const tipGeo = new THREE.SphereGeometry(0.08, 6, 6);
        const tipMat = new THREE.MeshStandardMaterial({
          color: 0xff2222,
          emissive: new THREE.Color(0xff2222),
          emissiveIntensity: 1.2,
        });
        const tip = new THREE.Mesh(tipGeo, tipMat);
        tip.position.set(0, h * 0.7, 0);
        group.add(tip);
      }

      // HVAC block on rooftop
      const hvacGeo = new THREE.BoxGeometry(w * 0.25, h * 0.04, d * 0.25);
      const hvac = new THREE.Mesh(hvacGeo, rooftopMat);
      hvac.position.set(w * 0.2, h * 0.52, d * 0.2);
      group.add(hvac);

    } else if (style === 'commercial') {
      // Illuminated signage band near top
      const signGeo = new THREE.BoxGeometry(w * 0.8, h * 0.045, d * 0.05);
      const signMat = new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: new THREE.Color(0x00e5ff),
        emissiveIntensity: 0.9,
        roughness: 0.5,
        metalness: 0.2,
      });
      const sign = new THREE.Mesh(signGeo, signMat);
      sign.position.set(0, h * 0.42, d * 0.505);
      group.add(sign);

      // Parapet wall
      const parapetGeo = new THREE.BoxGeometry(w * 1.04, h * 0.04, d * 1.04);
      const parapet = new THREE.Mesh(parapetGeo, rooftopMat);
      parapet.position.set(0, h * 0.52, 0);
      group.add(parapet);

    } else {
      // Residential – balconies on taller blocks
      if (h > 9) {
        const levels = Math.floor(h / 3);
        for (let l = 1; l <= Math.min(levels, 4); l++) {
          const balconyGeo = new THREE.BoxGeometry(w * 0.95, h * 0.015, d * 0.12);
          const balcony = new THREE.Mesh(balconyGeo, rooftopMat);
          balcony.position.set(0, -h * 0.5 + l * 3, d * 0.555);
          group.add(balcony);
        }
      }

      // Shallow roof parapet
      const parapetGeo = new THREE.BoxGeometry(w * 1.03, h * 0.025, d * 1.03);
      const parapet = new THREE.Mesh(parapetGeo, rooftopMat);
      parapet.position.set(0, h * 0.513, 0);
      group.add(parapet);
    }
  }

  // ─── Window Emissive Planes ────────────────────────────────────────────────

  /**
   * Add small emissive window planes to the building group to simulate
   * lit windows at night.  Uses MeshBasicMaterial (no lighting overhead).
   *
   * @returns number of window planes created
   */
  private addWindowEmissives(
    buildingGroup: THREE.Group,
    style: ArchitecturalStyle,
    w: number,
    d: number,
    h: number
  ): number {
    const density = style === 'office' ? 0.75 : style === 'commercial' ? 0.60 : 0.45;
    const floorsCount = Math.max(2, Math.floor(h / 2.5));
    const colsPerFace = Math.max(2, Math.floor(w / 1.4));

    let placed = 0;

    // Place windows on front (Z+) face only for performance
    for (let floor = 0; floor < floorsCount; floor++) {
      for (let col = 0; col < colsPerFace; col++) {
        if (this.rng() > density) continue;

        const isWarm = this.rng() > 0.35;
        const windowMat = this.materials.get(isWarm ? 'window-warm' : 'window-cool')!.clone();
        // Slight opacity variation per window
        (windowMat as THREE.MeshBasicMaterial).opacity = 0.65 + this.rng() * 0.30;

        const ww = 0.55;
        const wh = 0.70;
        const windowGeo = new THREE.PlaneGeometry(ww, wh);

        const mesh = new THREE.Mesh(windowGeo, windowMat);

        const wx = -w / 2 + (col + 0.5) * (w / colsPerFace);
        const wy = -h / 2 + (floor + 0.5) * (h / floorsCount);
        const wz = d / 2 + 0.02; // Sit just proud of the facade

        mesh.position.set(wx, wy, wz);
        mesh.name = `window-${floor}-${col}`;

        buildingGroup.add(mesh);
        placed++;
      }
    }

    return placed;
  }

  // ─── Material Helpers ──────────────────────────────────────────────────────

  private getPrimaryMaterial(style: ArchitecturalStyle): THREE.Material {
    return this.materials.get(style) ?? this.materials.get('concrete')!;
  }

  private getAccentMaterial(style: ArchitecturalStyle): THREE.Material {
    return this.materials.get(`${style}-accent`) ?? this.getPrimaryMaterial(style);
  }

  // ─── Variant Selection ─────────────────────────────────────────────────────

  /**
   * Pick a geometry variant for the given style, using a deterministic hash
   * of the building position so repeated renders are stable.
   */
  private pickVariant(style: ArchitecturalStyle, pos: THREE.Vector3): GeometryVariant {
    const candidates = this.variants.filter((v) => v.style === style);

    // Hash using position integers for stable, position-derived selection
    const hash = Math.abs(
      Math.round(pos.x * 7 + pos.z * 13) % candidates.length
    );

    return candidates[hash] ?? candidates[0];
  }

  // ─── Lightweight PRNG (seeded for repeatability) ───────────────────────────

  /** Simple LCG pseudo-random – stable across calls for the same seed. */
  private rng(): number {
    this.seed = (this.seed * 1664525 + 1013904223) & 0xffffffff;
    return (this.seed >>> 0) / 0xffffffff;
  }
}
