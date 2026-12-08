import * as THREE from 'three';

export interface StreetBuilderConfig {
  roadWidth: number;       // Width of each road lane pair (default: 8)
  blockSize: number;       // City block size (default: 30)
  lampInterval: number;    // Distance between street lamps (default: 10)
  gridSize: number;        // Number of blocks in each direction (default: 3)
}

export interface StreetNetwork {
  group: THREE.Group;
  intersections: THREE.Vector3[];
  lampLights: THREE.PointLight[];
}

/**
 * StreetBuilder — generates a procedural street grid with:
 *  - Road surface planes with asphalt material
 *  - Center line and lane division markings with subtle emissive glow
 *  - Street lamps at regular intervals with warm PointLights
 *  - Sidewalk planes alongside roads
 *  - Intersection nodes for car path planning
 */
export class StreetBuilder {
  private config: StreetBuilderConfig;
  private materials: Map<string, THREE.Material> = new Map();

  constructor(config: Partial<StreetBuilderConfig> = {}) {
    this.config = {
      roadWidth: config.roadWidth ?? 8,
      blockSize: config.blockSize ?? 30,
      lampInterval: config.lampInterval ?? 10,
      gridSize: config.gridSize ?? 3,
    };
    this.buildMaterials();
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  /**
   * Build the complete street network and return it as a single group.
   */
  public build(): StreetNetwork {
    const group = new THREE.Group();
    group.name = 'street-network';

    const intersections: THREE.Vector3[] = [];
    const lampLights: THREE.PointLight[] = [];

    const { roadWidth, blockSize, gridSize } = this.config;
    const step = blockSize + roadWidth;
    const halfGrid = (gridSize * step) / 2;

    // ── Ground plane (large base) ────────────────────────────────────────────
    const groundGeo = new THREE.PlaneGeometry(step * gridSize * 2, step * gridSize * 2);
    const ground = new THREE.Mesh(groundGeo, this.materials.get('asphalt')!);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.name = 'ground';
    group.add(ground);

    // ── Road segments ────────────────────────────────────────────────────────
    for (let i = -gridSize; i <= gridSize; i++) {
      const pos = i * step;

      // East-West road (along X axis)
      const ewRoad = this.createRoadSegment(step * gridSize * 2, roadWidth, 'EW');
      ewRoad.position.set(0, 0.01, pos);
      group.add(ewRoad);

      // North-South road (along Z axis)
      const nsRoad = this.createRoadSegment(roadWidth, step * gridSize * 2, 'NS');
      nsRoad.position.set(pos, 0.01, 0);
      group.add(nsRoad);

      // Road markings for EW road
      this.addRoadMarkings(group, step * gridSize * 2, roadWidth, 0, pos, false);
      // Road markings for NS road
      this.addRoadMarkings(group, roadWidth, step * gridSize * 2, pos, 0, true);

      // Intersections at grid crossings
      for (let j = -gridSize; j <= gridSize; j++) {
        intersections.push(new THREE.Vector3(i * step, 0, j * step));
      }

      // Sidewalks alongside EW road
      for (const side of [-1, 1]) {
        const swalk = this.createSidewalk(step * gridSize * 2, 1.5);
        swalk.position.set(0, 0.015, pos + side * (roadWidth / 2 + 0.75));
        group.add(swalk);
      }

      // Street lamps
      for (let x = -halfGrid; x <= halfGrid; x += this.config.lampInterval) {
        const lamp = this.createLamp();
        lamp.position.set(x, 0, pos + roadWidth / 2 + 1.2);
        group.add(lamp);

        const light = new THREE.PointLight(0xffd280, 1.2, 18, 2);
        light.position.set(x, 5.5, pos + roadWidth / 2 + 1.2);
        group.add(light);
        lampLights.push(light);
      }
    }

    // ── Crosswalk stripes at major intersections ──────────────────────────────
    for (let i = -gridSize; i <= gridSize; i++) {
      for (let j = -gridSize; j <= gridSize; j++) {
        this.addCrosswalk(group, i * step, j * step);
      }
    }

    return { group, intersections, lampLights };
  }

  /** Dispose all materials. */
  public dispose(): void {
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private buildMaterials(): void {
    this.materials.set('asphalt', new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.95,
      metalness: 0.02,
    }));

    this.materials.set('marking', new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.12,
      roughness: 0.8,
      metalness: 0.0,
    }));

    this.materials.set('sidewalk', new THREE.MeshStandardMaterial({
      color: 0x606060,
      roughness: 0.9,
      metalness: 0.0,
    }));

    this.materials.set('lamp-pole', new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.4,
      metalness: 0.8,
    }));

    this.materials.set('lamp-head', new THREE.MeshStandardMaterial({
      color: 0xffd280,
      emissive: new THREE.Color(0xffd280),
      emissiveIntensity: 1.5,
    }));
  }

  private createRoadSegment(w: number, d: number, name: string): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(w, d);
    const mesh = new THREE.Mesh(geo, this.materials.get('asphalt')!);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    mesh.name = `road-${name}`;
    return mesh;
  }

  private createSidewalk(length: number, width: number): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(length, width);
    const mesh = new THREE.Mesh(geo, this.materials.get('sidewalk')!);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    mesh.name = 'sidewalk';
    return mesh;
  }

  private addRoadMarkings(
    group: THREE.Group,
    roadLength: number,
    roadWidth: number,
    cx: number,
    cz: number,
    rotated: boolean
  ): void {
    const dashLength = 2;
    const dashGap = 2;
    const totalDashes = Math.floor(roadLength / (dashLength + dashGap));

    for (let i = 0; i < totalDashes; i++) {
      const geo = new THREE.PlaneGeometry(
        rotated ? 0.12 : dashLength,
        rotated ? dashLength : 0.12
      );
      const mesh = new THREE.Mesh(geo, this.materials.get('marking')!);
      mesh.rotation.x = -Math.PI / 2;
      mesh.name = 'road-marking';

      const offset = -roadLength / 2 + i * (dashLength + dashGap) + dashLength / 2;
      if (rotated) {
        mesh.position.set(cx, 0.02, cz + offset);
      } else {
        mesh.position.set(cx + offset, 0.02, cz);
      }
      group.add(mesh);
    }
  }

  private addCrosswalk(group: THREE.Group, cx: number, cz: number): void {
    const stripeCount = 5;
    const stripeW = 0.6;
    const stripeGap = 0.5;

    for (let i = 0; i < stripeCount; i++) {
      // North-facing crosswalk
      const geo = new THREE.PlaneGeometry(this.config.roadWidth * 0.7, stripeW);
      const mesh = new THREE.Mesh(geo, this.materials.get('marking')!);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(
        cx,
        0.02,
        cz + this.config.roadWidth / 2 + i * (stripeW + stripeGap)
      );
      mesh.name = 'crosswalk';
      group.add(mesh);
    }
  }

  private createLamp(): THREE.Group {
    const g = new THREE.Group();
    g.name = 'street-lamp';

    // Pole
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 5.5, 8),
      this.materials.get('lamp-pole')!
    );
    pole.position.y = 2.75;
    pole.castShadow = true;
    g.add(pole);

    // Arm
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6),
      this.materials.get('lamp-pole')!
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.6, 5.5, 0);
    g.add(arm);

    // Light head
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      this.materials.get('lamp-head')!
    );
    head.position.set(1.2, 5.5, 0);
    g.add(head);

    return g;
  }
}
