import { Vector2 } from '../math/Vector2';
import { Matrix2D } from '../math/Matrix2D';
import { BoundingBox } from '../math/Geometry';

/**
 * Easing function for smooth animations
 */
type EasingFunction = (t: number) => number;

/**
 * Easing functions
 */
const Easing = {
  linear: (t: number): number => t,
  easeInOut: (t: number): number => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  easeOut: (t: number): number => t * (2 - t),
  easeIn: (t: number): number => t * t,
};

/**
 * Animation state for smooth transitions
 */
interface Animation {
  startTime: number;
  duration: number;
  startValue: number;
  endValue: number;
  easing: EasingFunction;
  onUpdate: (value: number) => void;
  onComplete?: () => void;
}

/**
 * Viewport manages the camera/view transform for the canvas
 * Handles zoom, pan, and coordinate transformations
 */
export class Viewport {
  private _zoom: number = 1;
  private _pan: Vector2 = Vector2.zero();
  private _canvasWidth: number = 0;
  private _canvasHeight: number = 0;

  // Zoom constraints
  private _minZoom: number = 0.01;
  private _maxZoom: number = 100;

  // Pan momentum
  private _velocity: Vector2 = Vector2.zero();
  private _friction: number = 0.92;
  private _momentumEnabled: boolean = true;

  // Animations
  private _activeAnimations: Animation[] = [];
  private _animationFrameId: number | null = null;

  // Transform matrix cache
  private _transformMatrix: Matrix2D = Matrix2D.identity();
  private _inverseMatrix: Matrix2D | null = null;
  private _matrixDirty: boolean = true;

  constructor(canvasWidth: number, canvasHeight: number) {
    this._canvasWidth = canvasWidth;
    this._canvasHeight = canvasHeight;
  }

  /**
   * Get the current zoom level
   */
  get zoom(): number {
    return this._zoom;
  }

  /**
   * Set the zoom level (clamped to min/max)
   */
  set zoom(value: number) {
    this._zoom = Math.max(this._minZoom, Math.min(this._maxZoom, value));
    this._matrixDirty = true;
  }

  /**
   * Get the current pan offset
   */
  get pan(): Vector2 {
    return this._pan.clone();
  }

  /**
   * Set the pan offset
   */
  set pan(value: Vector2) {
    this._pan = value.clone();
    this._matrixDirty = true;
  }

  /**
   * Get canvas dimensions
   */
  get canvasWidth(): number {
    return this._canvasWidth;
  }

  get canvasHeight(): number {
    return this._canvasHeight;
  }

  /**
   * Update canvas dimensions
   */
  setCanvasSize(width: number, height: number): void {
    this._canvasWidth = width;
    this._canvasHeight = height;
    this._matrixDirty = true;
  }

  /**
   * Get zoom constraints
   */
  getZoomConstraints(): { min: number; max: number } {
    return { min: this._minZoom, max: this._maxZoom };
  }

  /**
   * Set zoom constraints
   */
  setZoomConstraints(min: number, max: number): void {
    this._minZoom = min;
    this._maxZoom = max;
    this.zoom = this._zoom; // Re-clamp current zoom
  }

  /**
   * Get the viewport center in world coordinates
   */
  getCenter(): Vector2 {
    return this.screenToWorld(
      new Vector2(this._canvasWidth / 2, this._canvasHeight / 2)
    );
  }

  /**
   * Zoom to a target level with smooth animation
   * @param targetZoom The target zoom level
   * @param centerPoint The point to zoom towards (in screen coordinates)
   * @param duration Animation duration in milliseconds
   */
  zoomTo(
    targetZoom: number,
    centerPoint?: Vector2,
    duration: number = 300
  ): void {
    targetZoom = Math.max(this._minZoom, Math.min(this._maxZoom, targetZoom));

    if (duration === 0) {
      this.setZoom(targetZoom, centerPoint);
      return;
    }

    const startZoom = this._zoom;
    const center = centerPoint || new Vector2(this._canvasWidth / 2, this._canvasHeight / 2);
    const worldPoint = this.screenToWorld(center);

    this._addAnimation({
      startTime: performance.now(),
      duration,
      startValue: startZoom,
      endValue: targetZoom,
      easing: Easing.easeOut,
      onUpdate: (zoom) => {
        this._zoom = zoom;
        // Adjust pan to keep the world point under the cursor
        const newScreenPoint = this.worldToScreen(worldPoint);
        const delta = center.subtract(newScreenPoint);
        this._pan = this._pan.add(delta);
        this._matrixDirty = true;
      },
    });
  }

  /**
   * Set zoom immediately without animation
   */
  setZoom(targetZoom: number, centerPoint?: Vector2): void {
    targetZoom = Math.max(this._minZoom, Math.min(this._maxZoom, targetZoom));
    const center = centerPoint || new Vector2(this._canvasWidth / 2, this._canvasHeight / 2);
    const worldPoint = this.screenToWorld(center);

    this._zoom = targetZoom;
    this._matrixDirty = true;

    // Adjust pan to keep the world point under the cursor
    const newScreenPoint = this.worldToScreen(worldPoint);
    const delta = center.subtract(newScreenPoint);
    this._pan = this._pan.add(delta);
    this._matrixDirty = true;
  }

  /**
   * Zoom by a delta (e.g., from mouse wheel)
   */
  zoomBy(delta: number, centerPoint?: Vector2): void {
    const zoomFactor = 1 + delta * 0.001;
    this.setZoom(this._zoom * zoomFactor, centerPoint);
  }

  /**
   * Pan to a target position with optional smooth animation
   */
  panTo(target: Vector2, duration: number = 0): void {
    if (duration === 0) {
      this._pan = target.clone();
      this._matrixDirty = true;
      return;
    }

    const startPan = this._pan.clone();

    this._addAnimation({
      startTime: performance.now(),
      duration,
      startValue: 0,
      endValue: 1,
      easing: Easing.easeOut,
      onUpdate: (t) => {
        this._pan = startPan.lerp(target, t);
        this._matrixDirty = true;
      },
    });
  }

  /**
   * Pan by a delta amount
   */
  panBy(delta: Vector2): void {
    this._pan = this._pan.add(delta);
    this._matrixDirty = true;

    if (this._momentumEnabled) {
      this._velocity = delta;
    }
  }

  /**
   * Apply momentum to panning (call in update loop)
   */
  applyMomentum(): void {
    if (!this._momentumEnabled) return;

    if (this._velocity.lengthSquared() > 0.01) {
      this._pan = this._pan.add(this._velocity);
      this._velocity = this._velocity.multiply(this._friction);
      this._matrixDirty = true;
    } else {
      this._velocity = Vector2.zero();
    }
  }

  /**
   * Stop any momentum
   */
  stopMomentum(): void {
    this._velocity = Vector2.zero();
  }

  /**
   * Fit content within the viewport
   */
  fitBounds(bounds: BoundingBox, padding: number = 50): void {
    const availableWidth = this._canvasWidth - padding * 2;
    const availableHeight = this._canvasHeight - padding * 2;

    const scaleX = availableWidth / bounds.width;
    const scaleY = availableHeight / bounds.height;
    const scale = Math.min(scaleX, scaleY);

    this._zoom = Math.max(this._minZoom, Math.min(this._maxZoom, scale));

    // Center the bounds
    const center = new Vector2(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2
    );

    this._pan = new Vector2(
      this._canvasWidth / 2 - center.x * this._zoom,
      this._canvasHeight / 2 - center.y * this._zoom
    );

    this._matrixDirty = true;
  }

  /**
   * Reset viewport to default state
   */
  reset(): void {
    this._zoom = 1;
    this._pan = Vector2.zero();
    this._velocity = Vector2.zero();
    this._matrixDirty = true;
  }

  /**
   * Convert screen coordinates to world coordinates
   */
  screenToWorld(screenPoint: Vector2): Vector2 {
    const inverse = this._getInverseMatrix();
    if (!inverse) return screenPoint;
    return inverse.transformPoint(screenPoint);
  }

  /**
   * Convert world coordinates to screen coordinates
   */
  worldToScreen(worldPoint: Vector2): Vector2 {
    return this.getTransformMatrix().transformPoint(worldPoint);
  }

  /**
   * Get the visible bounds in world coordinates
   */
  getVisibleBounds(): BoundingBox {
    const topLeft = this.screenToWorld(Vector2.zero());
    const bottomRight = this.screenToWorld(
      new Vector2(this._canvasWidth, this._canvasHeight)
    );

    return {
      x: topLeft.x,
      y: topLeft.y,
      width: bottomRight.x - topLeft.x,
      height: bottomRight.y - topLeft.y,
    };
  }

  /**
   * Get the transformation matrix
   */
  getTransformMatrix(): Matrix2D {
    if (this._matrixDirty) {
      this._updateMatrix();
    }
    return this._transformMatrix;
  }

  /**
   * Update the cached transformation matrix
   */
  private _updateMatrix(): void {
    this._transformMatrix = Matrix2D.identity()
      .translate(this._pan.x, this._pan.y)
      .scale(this._zoom, this._zoom);

    this._inverseMatrix = null; // Invalidate inverse cache
    this._matrixDirty = false;
  }

  /**
   * Get the inverse transformation matrix
   */
  private _getInverseMatrix(): Matrix2D | null {
    if (!this._inverseMatrix) {
      this._inverseMatrix = this.getTransformMatrix().inverse();
    }
    return this._inverseMatrix;
  }

  /**
   * Add an animation
   */
  private _addAnimation(animation: Animation): void {
    this._activeAnimations.push(animation);

    if (this._animationFrameId === null) {
      this._startAnimationLoop();
    }
  }

  /**
   * Start the animation loop
   */
  private _startAnimationLoop(): void {
    const animate = (): void => {
      const currentTime = performance.now();
      const remainingAnimations: Animation[] = [];

      for (const animation of this._activeAnimations) {
        const elapsed = currentTime - animation.startTime;
        const progress = Math.min(elapsed / animation.duration, 1);
        const easedProgress = animation.easing(progress);

        const value =
          animation.startValue +
          (animation.endValue - animation.startValue) * easedProgress;

        animation.onUpdate(value);

        if (progress < 1) {
          remainingAnimations.push(animation);
        } else if (animation.onComplete) {
          animation.onComplete();
        }
      }

      this._activeAnimations = remainingAnimations;

      if (this._activeAnimations.length > 0) {
        this._animationFrameId = requestAnimationFrame(animate);
      } else {
        this._animationFrameId = null;
      }
    };

    this._animationFrameId = requestAnimationFrame(animate);
  }

  /**
   * Cancel all active animations
   */
  cancelAnimations(): void {
    this._activeAnimations = [];
    if (this._animationFrameId !== null) {
      cancelAnimationFrame(this._animationFrameId);
      this._animationFrameId = null;
    }
  }

  /**
   * Update viewport (call in main update loop)
   */
  update(): void {
    this.applyMomentum();
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.cancelAnimations();
  }
}
