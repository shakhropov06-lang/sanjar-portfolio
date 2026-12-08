import * as THREE from 'three';

export interface DriftPath {
  positions: THREE.Vector3[];
  duration: number;
  type: 'circular' | 'figure8' | 'straight';
}

export interface CarAnimationConfig {
  enableDrift: boolean;
  driftRadius: number;
  driftSpeed: number;
  animationDuration: number;
  enableBanking: boolean;
  maxBankAngle: number;
}

export class CarAnimationController {
  private config: CarAnimationConfig;
  private currentPath: DriftPath | null = null;
  private animationStartTime: number = 0;
  private isAnimating: boolean = false;
  private onCompleteCallback?: () => void;

  constructor(config: Partial<CarAnimationConfig> = {}) {
    this.config = {
      enableDrift: true,
      driftRadius: 12,
      driftSpeed: 0.6,
      animationDuration: 10000, // 10 seconds
      enableBanking: true,
      maxBankAngle: Math.PI / 12, // 15 degrees
      ...config
    };
  }

  /**
   * Start the drift animation sequence
   */
  public startDriftSequence(onComplete?: () => void): void {
    this.onCompleteCallback = onComplete;
    this.currentPath = this.createDriftPath();
    this.animationStartTime = Date.now();
    this.isAnimating = true;

    console.log(`🏁 Starting drift sequence: ${this.currentPath.type} (${this.config.animationDuration}ms)`);
  }

  /**
   * Update car position and rotation based on drift animation.
   * Returns extended state including steeringAngle for WheelAnimationController.
   */
  public updateCarPosition(carGroup: THREE.Group): {
    position: THREE.Vector3;
    rotation: THREE.Euler;
    bankAngle: number;
    speed: number;
    steeringAngle: number;
    isDrifting: boolean;
  } {
    if (!this.isAnimating || !this.currentPath) {
      return {
        position: carGroup.position.clone(),
        rotation: carGroup.rotation.clone(),
        bankAngle: 0,
        speed: 0,
        steeringAngle: 0,
        isDrifting: false,
      };
    }

    const elapsed = Date.now() - this.animationStartTime;
    const progress = Math.min(elapsed / this.config.animationDuration, 1);

    if (progress >= 1) {
      this.completeDriftSequence();
      return {
        position: carGroup.position.clone(),
        rotation: carGroup.rotation.clone(),
        bankAngle: 0,
        speed: 0,
        steeringAngle: 0,
        isDrifting: false,
      };
    }

    const animationData = this.calculatePositionFromPath(progress);
    
    // Update car position - Y ni saqlaymiz (mashina yerda tursin)
    const currentY = carGroup.position.y;
    carGroup.position.x = animationData.position.x;
    carGroup.position.z = animationData.position.z;
    // Y ni o'zgartirmaymiz - CarModel tomonidan to'g'ri o'rnatilgan
    
    // Calculate car rotation to face movement direction
    const lookDirection = animationData.direction.clone().normalize();
    const targetRotation = Math.atan2(lookDirection.x, lookDirection.z);
    carGroup.rotation.y = targetRotation;

    // Banking effect during turns
    let bankAngle = 0;
    if (this.config.enableBanking) {
      const curvature = animationData.curvature;
      bankAngle = Math.max(-this.config.maxBankAngle, 
                           Math.min(this.config.maxBankAngle, curvature * 2));
      carGroup.rotation.z = bankAngle;
    }

    // Subtle vertical bobbing - faqat kichik miqdor, asosiy Y ni saqlab
    const bobOffset = Math.sin(elapsed * 0.003) * 0.02;
    carGroup.position.y = currentY + bobOffset;

    return {
      position: animationData.position,
      rotation: new THREE.Euler(0, targetRotation, bankAngle),
      bankAngle,
      speed: animationData.speed,
      steeringAngle: animationData.curvature * this.config.maxBankAngle * 2,
      isDrifting: Math.abs(animationData.curvature) > 0.05,
    };
  }

  /**
   * Create a drift path based on current configuration
   */
  private createDriftPath(): DriftPath {
    const pathType = Math.random() > 0.5 ? 'circular' : 'figure8';
    
    switch (pathType) {
      case 'circular':
        return this.createCircularPath();
      case 'figure8':
        return this.createFigure8Path();
      default:
        return this.createCircularPath();
    }
  }

  /**
   * Create circular drift path
   */
  private createCircularPath(): DriftPath {
    const positions: THREE.Vector3[] = [];
    const segments = 64; // Smooth circle
    const radius = this.config.driftRadius;

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      positions.push(new THREE.Vector3(x, 0, z));
    }

    return {
      positions,
      duration: this.config.animationDuration,
      type: 'circular'
    };
  }

  /**
   * Create figure-8 drift path
   */
  private createFigure8Path(): DriftPath {
    const positions: THREE.Vector3[] = [];
    const segments = 128; // Extra smooth for figure-8
    const radius = this.config.driftRadius * 0.7; // Slightly smaller for figure-8

    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      
      // Lemniscate (figure-8) parametric equations
      const scale = radius / (1 + Math.cos(t) * Math.cos(t));
      const x = scale * Math.cos(t);
      const z = scale * Math.sin(t) * Math.cos(t);
      
      positions.push(new THREE.Vector3(x, 0, z));
    }

    return {
      positions,
      duration: this.config.animationDuration,
      type: 'figure8'
    };
  }

  /**
   * Calculate position and direction from path based on progress
   */
  private calculatePositionFromPath(progress: number): {
    position: THREE.Vector3;
    direction: THREE.Vector3;
    curvature: number;
    speed: number;
  } {
    if (!this.currentPath) {
      return {
        position: new THREE.Vector3(),
        direction: new THREE.Vector3(0, 0, 1),
        curvature: 0,
        speed: 0
      };
    }

    const positions = this.currentPath.positions;
    const totalSegments = positions.length - 1;
    
    // Apply easing for more natural movement
    const easedProgress = this.easeInOutCubic(progress);
    const segmentFloat = easedProgress * totalSegments;
    const segmentIndex = Math.floor(segmentFloat);
    const segmentProgress = segmentFloat - segmentIndex;

    // Clamp to valid range
    const currentIndex = Math.min(segmentIndex, totalSegments - 1);
    const nextIndex = Math.min(currentIndex + 1, totalSegments);

    // Interpolate position
    const currentPos = positions[currentIndex];
    const nextPos = positions[nextIndex];
    const position = currentPos.clone().lerp(nextPos, segmentProgress);

    // Calculate direction (tangent)
    let direction: THREE.Vector3;
    if (nextIndex < totalSegments) {
      direction = nextPos.clone().sub(currentPos).normalize();
    } else {
      // Loop back to start for continuous animation
      direction = positions[1].clone().sub(positions[0]).normalize();
    }

    // Calculate curvature (for banking effect)
    let curvature = 0;
    if (currentIndex > 0 && currentIndex < totalSegments - 1) {
      const prevPos = positions[currentIndex - 1];
      const currentPos = positions[currentIndex];
      const nextPos = positions[currentIndex + 1];
      
      const vec1 = currentPos.clone().sub(prevPos).normalize();
      const vec2 = nextPos.clone().sub(currentPos).normalize();
      const cross = vec1.clone().cross(vec2);
      curvature = cross.y * 5; // Amplify for visible banking
    }

    // Variable speed (slower in tight turns, faster on straights)
    const baseSpeed = this.config.driftSpeed;
    const speedMultiplier = 1 - Math.abs(curvature) * 0.3;
    const speed = baseSpeed * Math.max(0.5, speedMultiplier);

    return { position, direction, curvature, speed };
  }

  /**
   * Smooth easing function for natural car movement
   */
  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * Complete the drift sequence
   */
  private completeDriftSequence(): void {
    this.isAnimating = false;
    console.log('🏁 Drift sequence completed');
    
    if (this.onCompleteCallback) {
      this.onCompleteCallback();
    }
  }

  /**
   * Check if animation is currently running
   */
  public isRunning(): boolean {
    return this.isAnimating;
  }

  /**
   * Get progress of current animation (0-1)
   */
  public getProgress(): number {
    if (!this.isAnimating) return 1;
    
    const elapsed = Date.now() - this.animationStartTime;
    return Math.min(elapsed / this.config.animationDuration, 1);
  }

  /**
   * Stop the current animation
   */
  public stop(): void {
    this.isAnimating = false;
    this.currentPath = null;
  }

  /**
   * Get current path information
   */
  public getCurrentPath(): DriftPath | null {
    return this.currentPath;
  }

  /**
   * Update configuration
   */
  public updateConfig(newConfig: Partial<CarAnimationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}