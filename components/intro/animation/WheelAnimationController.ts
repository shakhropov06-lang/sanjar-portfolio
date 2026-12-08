import * as THREE from 'three';

// ─── Types ────────────────────────────────────────────────────────────────────

/** Identifies the role of a wheel in the steering / suspension system. */
export type WheelPosition = 'front-left' | 'front-right' | 'rear-left' | 'rear-right';

/** Per-wheel node with its role metadata. */
export interface WheelNode {
  object: THREE.Object3D;
  position: WheelPosition;
  /** Radius in world units (default 0.38 matches the procedural car). */
  radius?: number;
}

/**
 * Snapshot of the car's kinematic state passed each frame by the caller.
 * All values are in Three.js world units / radians.
 */
export interface CarState {
  /** Scalar speed in units/s (always ≥ 0). */
  speed: number;
  /** Steering angle in radians.
   *  Positive → turning right, negative → turning left.
   *  Typically derived from the path tangent direction change. */
  steeringAngle: number;
  /** Bank angle of the car body in radians (roll around the Z-axis).
   *  Positive → tilting right (left-hand turns), negative → tilting left. */
  bankAngle: number;
  /** Seconds elapsed since last frame. */
  deltaTime: number;
}

/** Steering mode for the controller. */
export type SteeringMode = 'front-wheel' | 'all-wheel';

/** Configuration for WheelAnimationController. */
export interface WheelAnimationConfig {
  /**
   * Default wheel radius used when WheelNode.radius is not supplied.
   * Should match the actual geometry radius so the no-slip condition is exact.
   * Default: 0.38 (matches procedural car geometry).
   */
  defaultWheelRadius: number;

  /**
   * Maximum steering angle applied to front wheels, in radians.
   * Default: 35 degrees = Math.PI / 180 * 35 ≈ 0.6109 rad.
   */
  maxSteeringAngle: number;

  /**
   * Reduction factor for rear-wheel steering in 'all-wheel' mode.
   * Rear wheels steer at (steeringAngle * rearSteeringRatio).
   * Default: 0.3 (30 % of front steering).
   */
  rearSteeringRatio: number;

  /** Steering mode: 'front-wheel' or 'all-wheel'. Default: 'front-wheel'. */
  steeringMode: SteeringMode;

  /**
   * Maximum vertical displacement for suspension compression/extension
   * in world units. Default: 0.06.
   */
  maxSuspensionTravel: number;

  /**
   * Smoothing factor for suspension animation (0–1).
   * Higher values = faster response. Default: 0.12.
   */
  suspensionSmoothing: number;

  /**
   * Smoothing factor applied to steering angle changes each frame (0–1).
   * Prevents instant snapping of the wheels. Default: 0.18.
   */
  steeringSmoothing: number;
}

// ─── Default configuration ────────────────────────────────────────────────────

const DEFAULT_CONFIG: WheelAnimationConfig = {
  defaultWheelRadius: 0.38,
  maxSteeringAngle: (Math.PI / 180) * 35, // 35 degrees
  rearSteeringRatio: 0.3,
  steeringMode: 'front-wheel',
  maxSuspensionTravel: 0.06,
  suspensionSmoothing: 0.12,
  steeringSmoothing: 0.18,
};

// ─── WheelAnimationController ─────────────────────────────────────────────────

/**
 * WheelAnimationController
 *
 * Drives realistic wheel animation for the intro car, including:
 *
 * 1. **No-slip rotation** — wheel rotation angle is incremented each frame by
 *    `(speed * deltaTime) / wheelRadius`.  This ensures the contact-patch
 *    velocity matches the car velocity (no sliding artefact).
 *
 * 2. **Steering** — front wheels (and optionally rear wheels in all-wheel mode)
 *    are rotated around the local Y-axis by the steering angle, clamped to
 *    ±maxSteeringAngle.  A smoothing factor prevents instant snap.
 *
 * 3. **Suspension** — each wheel's local Y position is displaced based on the
 *    banking / centripetal force the car is experiencing.  Outer wheels compress
 *    slightly while inner wheels extend, matching real suspension behaviour.
 *
 * Usage:
 * ```ts
 * const controller = new WheelAnimationController(wheelNodes, { steeringMode: 'front-wheel' });
 *
 * // Every animation frame:
 * controller.update({ speed, steeringAngle, bankAngle, deltaTime });
 * ```
 *
 * The controller is **standalone** — it has no direct dependency on other
 * intro system files. Pass `THREE.Object3D` wheel nodes obtained from
 * `CarModel.getWheels()` or any other source.
 */
export class WheelAnimationController {
  private wheels: WheelNode[];
  private config: WheelAnimationConfig;

  // ── Internal state ──────────────────────────────────────────────────────────

  /** Accumulated rotation angle (radians) for each wheel (index matches this.wheels). */
  private rotationAccumulator: number[];

  /** Current (smoothed) steering angle applied to steered wheels. */
  private currentSteeringAngle: number = 0;

  /** Current (smoothed) suspension displacement per wheel. */
  private currentSuspensionDisplacement: number[];

  /** Resting Y position of each wheel (captured on first update). */
  private restY: (number | null)[];

  constructor(
    wheels: THREE.Object3D[] | WheelNode[],
    config: Partial<WheelAnimationConfig> = {}
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config };

    // Normalise the input: accept raw Object3D[] or WheelNode[]
    this.wheels = this.normaliseWheelInput(wheels);

    const n = this.wheels.length;
    this.rotationAccumulator = new Array(n).fill(0);
    this.currentSuspensionDisplacement = new Array(n).fill(0);
    this.restY = new Array(n).fill(null);
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  /**
   * Update all wheel animations for this frame.
   *
   * Call once per animation frame, ideally inside `requestAnimationFrame`.
   *
   * @param carState Current kinematic state of the car.
   */
  public update(carState: CarState): void {
    const { speed, steeringAngle, bankAngle, deltaTime } = carState;

    // Capture resting positions on first call
    this.captureRestPositions();

    // 1. No-slip rotation
    this.updateRotation(speed, deltaTime);

    // 2. Steering
    this.updateSteering(steeringAngle);

    // 3. Suspension
    this.updateSuspension(bankAngle, steeringAngle);
  }

  /**
   * Replace the tracked wheel nodes (e.g. when a new model is loaded).
   */
  public setWheels(wheels: THREE.Object3D[] | WheelNode[]): void {
    this.wheels = this.normaliseWheelInput(wheels);
    const n = this.wheels.length;
    this.rotationAccumulator = new Array(n).fill(0);
    this.currentSuspensionDisplacement = new Array(n).fill(0);
    this.restY = new Array(n).fill(null);
  }

  /**
   * Reset all accumulated state (rotation, steering, suspension) to zero /
   * resting values.  Useful when a new drift sequence starts.
   */
  public reset(): void {
    this.rotationAccumulator.fill(0);
    this.currentSteeringAngle = 0;
    this.currentSuspensionDisplacement.fill(0);
    this.restY.fill(null);
  }

  /** Update the configuration at runtime. */
  public updateConfig(partial: Partial<WheelAnimationConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  /** Current number of tracked wheel nodes. */
  public get wheelCount(): number {
    return this.wheels.length;
  }

  /** Read-only view of tracked wheel nodes. */
  public getWheels(): Readonly<WheelNode[]> {
    return this.wheels;
  }

  // ─── Step 1 — No-slip rotation ───────────────────────────────────────────────

  /**
   * Increment each wheel's rotation angle by `(speed * dt) / radius`.
   *
   * This satisfies the no-slip constraint:
   *   v_contact = ω * r   →   Δθ = v * Δt / r
   *
   * Wheels rotate around their local X-axis (the axle direction).
   */
  private updateRotation(speed: number, deltaTime: number): void {
    for (let i = 0; i < this.wheels.length; i++) {
      const { object, radius } = this.wheels[i];
      const r = radius ?? this.config.defaultWheelRadius;

      // Δθ = v * Δt / r  (no-slip condition)
      const deltaTheta = (speed * deltaTime) / r;
      this.rotationAccumulator[i] += deltaTheta;

      // Apply rotation around local X axis (axle)
      object.rotation.x = this.rotationAccumulator[i];
    }
  }

  // ─── Step 2 — Steering ───────────────────────────────────────────────────────

  /**
   * Rotate front wheels (and optionally rear wheels) around the local Y-axis
   * based on the steering input.
   *
   * - Clamped to ±maxSteeringAngle (default ±35°).
   * - Smoothed each frame to prevent snapping.
   * - In 'all-wheel' mode rear wheels steer at `rearSteeringRatio` of the
   *   front angle (counter-steering for stability at high speed).
   */
  private updateSteering(targetSteeringAngle: number): void {
    // Clamp to physical maximum
    const clampedTarget = Math.max(
      -this.config.maxSteeringAngle,
      Math.min(this.config.maxSteeringAngle, targetSteeringAngle)
    );

    // Smooth the steering angle toward the target
    const alpha = this.config.steeringSmoothing;
    this.currentSteeringAngle +=
      (clampedTarget - this.currentSteeringAngle) * alpha;

    for (let i = 0; i < this.wheels.length; i++) {
      const { object, position } = this.wheels[i];
      const isFront = position === 'front-left' || position === 'front-right';
      const isRear = position === 'rear-left' || position === 'rear-right';

      if (isFront) {
        // Front wheels always steer
        object.rotation.y = this.currentSteeringAngle;
      } else if (isRear && this.config.steeringMode === 'all-wheel') {
        // Rear wheels counter-steer at reduced ratio
        object.rotation.y =
          -this.currentSteeringAngle * this.config.rearSteeringRatio;
      } else {
        // Rear wheels in front-wheel-only mode stay straight
        object.rotation.y = 0;
      }
    }
  }

  // ─── Step 3 — Suspension ─────────────────────────────────────────────────────

  /**
   * Displace each wheel along its local Y-axis to simulate suspension
   * compression during banking and cornering.
   *
   * Physics model (simplified):
   * - The car's bank angle (roll) indicates which side is loaded.
   * - Outer wheels (loaded side) compress; inner wheels extend.
   * - The magnitude also grows with steering angle (tighter turn = more load).
   *
   * Suspension displacement is smoothed to avoid abrupt jumps.
   */
  private updateSuspension(bankAngle: number, steeringAngle: number): void {
    const maxTravel = this.config.maxSuspensionTravel;

    // Combined load factor — banking is the primary contributor.
    // steeringAngle contributes a smaller fraction for cornering squat.
    const loadFactor = bankAngle + steeringAngle * 0.25;

    for (let i = 0; i < this.wheels.length; i++) {
      const { object, position } = this.wheels[i];
      const restY = this.restY[i] ?? 0;

      // Determine side-loading sign for this wheel
      const isLeft = position === 'front-left' || position === 'rear-left';
      const sideSign = isLeft ? -1 : 1; // positive bankAngle → right tilt → left wheels compress

      // Target displacement for this wheel
      const targetDisplacement = loadFactor * sideSign * maxTravel;
      const clampedTarget = Math.max(
        -maxTravel,
        Math.min(maxTravel, targetDisplacement)
      );

      // Smooth toward target
      const alpha = this.config.suspensionSmoothing;
      this.currentSuspensionDisplacement[i] +=
        (clampedTarget - this.currentSuspensionDisplacement[i]) * alpha;

      // Apply displacement relative to rest position
      object.position.y = restY + this.currentSuspensionDisplacement[i];
    }
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  /**
   * Capture the initial (resting) Y position of each wheel the first time it
   * has not yet been recorded. Called at the start of each update() invocation.
   */
  private captureRestPositions(): void {
    for (let i = 0; i < this.wheels.length; i++) {
      if (this.restY[i] === null) {
        this.restY[i] = this.wheels[i].object.position.y;
      }
    }
  }

  /**
   * Convert a mixed `THREE.Object3D[] | WheelNode[]` input into a canonical
   * `WheelNode[]`, inferring WheelPosition from the object name where possible.
   */
  private normaliseWheelInput(
    input: THREE.Object3D[] | WheelNode[]
  ): WheelNode[] {
    return (input as (THREE.Object3D | WheelNode)[]).map((item, idx) => {
      if (item instanceof THREE.Object3D) {
        return {
          object: item,
          position: this.inferWheelPosition(item.name, idx),
        };
      }
      return item as WheelNode;
    });
  }

  /**
   * Infer WheelPosition from common naming conventions used in car GLB models.
   *
   * Supports patterns like:
   *   wheel_fl, Wheel_FR, wheel.rl, WHEEL_RR,
   *   front_left, FrontRight, rear-left, RearRight,
   *   FL, FR, RL, RR
   *
   * Falls back to index-based assignment (FL, FR, RL, RR) for unknown names.
   */
  private inferWheelPosition(name: string, index: number): WheelPosition {
    const lower = name.toLowerCase();

    const front = lower.includes('front') || lower.includes('_f') || lower.endsWith('fl') || lower.endsWith('fr');
    const rear = lower.includes('rear') || lower.includes('_r') || lower.endsWith('rl') || lower.endsWith('rr') || lower.includes('back');
    const left = lower.includes('left') || lower.endsWith('fl') || lower.endsWith('rl') || lower.includes('_l');
    const right = lower.includes('right') || lower.endsWith('fr') || lower.endsWith('rr') || lower.includes('_r');

    if (front && left) return 'front-left';
    if (front && right) return 'front-right';
    if (rear && left) return 'rear-left';
    if (rear && right) return 'rear-right';

    // Fallback: assign by index order (FL=0, FR=1, RL=2, RR=3)
    const fallback: WheelPosition[] = ['front-left', 'front-right', 'rear-left', 'rear-right'];
    return fallback[index % 4];
  }
}
