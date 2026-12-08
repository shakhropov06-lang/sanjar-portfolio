import * as THREE from 'three';

export interface CameraShot {
  name: string;
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  duration: number;
  easing: 'linear' | 'easeInOut' | 'easeOut' | 'easeIn';
}

export interface CameraConfig {
  followDistance: number;
  followHeight: number;
  followSmoothing: number;
  enableCinematicShots: boolean;
  shotTransitionTime: number;
}

export class CameraController {
  private camera: THREE.PerspectiveCamera;
  private config: CameraConfig;
  private currentShot: CameraShot | null = null;
  private shotStartTime: number = 0;
  private isInCinematicMode: boolean = false;
  private cinematicSequence: CameraShot[] = [];
  private currentShotIndex: number = 0;
  private originalPosition: THREE.Vector3;
  private originalLookAt: THREE.Vector3;
  private targetPosition: THREE.Vector3;
  private targetLookAt: THREE.Vector3;
  private onSequenceComplete?: () => void;

  constructor(camera: THREE.PerspectiveCamera, config: Partial<CameraConfig> = {}) {
    this.camera = camera;
    this.config = {
      followDistance: 8, // 10->8 yaqinroq
      followHeight: 3.5, // 5->3.5 pastroq
      followSmoothing: 0.05,
      enableCinematicShots: true,
      shotTransitionTime: 2000,
      ...config
    };

    this.originalPosition = camera.position.clone();
    this.originalLookAt = new THREE.Vector3(0, 1, 0);
    this.targetPosition = camera.position.clone();
    this.targetLookAt = this.originalLookAt.clone();

    this.createCinematicSequence();
  }

  /**
   * Create cinematic shot sequence for drift animation
   */
  private createCinematicSequence(): void {
    this.cinematicSequence = [
      {
        name: 'Establishing Wide',
        position: new THREE.Vector3(0, 12, 25),
        lookAt: new THREE.Vector3(0, 2, 0),
        duration: 2000,
        easing: 'easeInOut'
      },
      {
        name: 'Low Chase',
        position: new THREE.Vector3(-8, 3, 12),
        lookAt: new THREE.Vector3(0, 1, 0),
        duration: 2500,
        easing: 'easeOut'
      },
      {
        name: 'Side Tracking',
        position: new THREE.Vector3(18, 6, 0),
        lookAt: new THREE.Vector3(0, 2, 0),
        duration: 2000,
        easing: 'linear'
      },
      {
        name: 'Overhead Dynamic',
        position: new THREE.Vector3(0, 20, 5),
        lookAt: new THREE.Vector3(0, 0, -5),
        duration: 1500,
        easing: 'easeIn'
      }
    ];
  }

  /**
   * Start cinematic sequence
   */
  public startCinematicSequence(onComplete?: () => void): void {
    if (!this.config.enableCinematicShots) return;
    
    this.onSequenceComplete = onComplete;
    this.isInCinematicMode = true;
    this.currentShotIndex = 0;
    this.startShot(this.cinematicSequence[0]);
    
    console.log('🎬 Starting cinematic camera sequence');
  }

  /**
   * Start a specific camera shot
   */
  private startShot(shot: CameraShot): void {
    this.currentShot = shot;
    this.shotStartTime = Date.now();
    
    console.log(`📹 Camera shot: ${shot.name}`);
  }

  /**
   * Update camera for car following
   */
  public followCar(carPosition: THREE.Vector3, carRotation: THREE.Euler): void {
    if (this.isInCinematicMode) return; // Don't follow during cinematic shots
    
    // Calculate desired camera position behind the car
    const carDirection = new THREE.Vector3(0, 0, 1).applyEuler(carRotation);
    const followOffset = carDirection.multiplyScalar(-this.config.followDistance);
    followOffset.y = this.config.followHeight;
    
    const desiredPosition = carPosition.clone().add(followOffset);
    
    // Smooth camera movement
    this.targetPosition.lerp(desiredPosition, this.config.followSmoothing);
    this.targetLookAt.copy(carPosition).add(new THREE.Vector3(0, 2, 0));
  }

  /**
   * Update camera for cinematic shots
   */
  public updateCinematicCamera(carPosition?: THREE.Vector3): void {
    if (!this.isInCinematicMode || !this.currentShot) return;

    const elapsed = Date.now() - this.shotStartTime;
    const progress = Math.min(elapsed / this.currentShot.duration, 1);
    
    // Apply easing
    const easedProgress = this.applyEasing(progress, this.currentShot.easing);
    
    // Dynamic shots that follow the car
    if (this.currentShot.name.includes('Chase') || this.currentShot.name.includes('Tracking')) {
      if (carPosition) {
        // Update shot to track car position
        const offset = this.currentShot.position.clone().normalize().multiplyScalar(this.config.followDistance);
        this.targetPosition.copy(carPosition).add(offset);
        this.targetLookAt.copy(carPosition).add(new THREE.Vector3(0, 1, 0));
      }
    } else {
      // Static or interpolated shots
      this.targetPosition.copy(this.currentShot.position);
      this.targetLookAt.copy(this.currentShot.lookAt);
    }
    
    // Check if shot is complete
    if (progress >= 1) {
      this.nextShot();
    }
  }

  /**
   * Move to next cinematic shot
   */
  private nextShot(): void {
    this.currentShotIndex++;
    
    if (this.currentShotIndex >= this.cinematicSequence.length) {
      this.endCinematicSequence();
    } else {
      this.startShot(this.cinematicSequence[this.currentShotIndex]);
    }
  }

  /**
   * End cinematic sequence and return to following
   */
  private endCinematicSequence(): void {
    this.isInCinematicMode = false;
    this.currentShot = null;
    this.currentShotIndex = 0;
    
    console.log('🎬 Cinematic sequence completed');
    
    if (this.onSequenceComplete) {
      this.onSequenceComplete();
    }
  }

  /**
   * Update camera position (call every frame)
   */
  public update(): void {
    // Smooth interpolation to target position
    this.camera.position.lerp(this.targetPosition, 0.08);
    this.camera.lookAt(this.targetLookAt);
  }

  /**
   * Handle mouse parallax when not in cinematic mode
   */
  public updateMouseParallax(mouseX: number, mouseY: number): void {
    if (this.isInCinematicMode) return;
    
    // Gentle parallax effect
    const parallaxStrength = 2;
    const basePosition = this.targetPosition.clone();
    
    this.targetPosition.x = basePosition.x + mouseX * parallaxStrength;
    this.targetPosition.y = basePosition.y - mouseY * parallaxStrength * 0.5;
  }

  /**
   * Apply easing functions
   */
  private applyEasing(t: number, easingType: string): number {
    switch (easingType) {
      case 'easeInOut':
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      case 'easeOut':
        return 1 - Math.pow(1 - t, 3);
      case 'easeIn':
        return t * t * t;
      case 'linear':
      default:
        return t;
    }
  }

  /**
   * Force exit cinematic mode
   */
  public exitCinematicMode(): void {
    this.isInCinematicMode = false;
    this.currentShot = null;
    
    // Return to original camera behavior
    this.targetPosition.copy(this.originalPosition);
    this.targetLookAt.copy(this.originalLookAt);
  }

  /**
   * Check if currently in cinematic mode
   */
  public isCinematic(): boolean {
    return this.isInCinematicMode;
  }

  /**
   * Get current shot information
   */
  public getCurrentShot(): CameraShot | null {
    return this.currentShot;
  }

  /**
   * Update configuration
   */
  public updateConfig(newConfig: Partial<CameraConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Reset to original position
   */
  public reset(): void {
    this.exitCinematicMode();
    this.targetPosition.copy(this.originalPosition);
    this.targetLookAt.copy(this.originalLookAt);
    this.camera.position.copy(this.originalPosition);
    this.camera.lookAt(this.originalLookAt);
  }

  /**
   * Create smooth transition effect
   */
  public createTransitionEffect(targetPos: THREE.Vector3, targetLookAt: THREE.Vector3, duration: number = 2000): void {
    // Could implement smooth transition animation here
    this.targetPosition.copy(targetPos);
    this.targetLookAt.copy(targetLookAt);
  }
}