import { Vector2 } from '../math/Vector2';
import { Matrix2D } from '../math/Matrix2D';
import { BoundingBox, Geometry } from '../math/Geometry';
import { Viewport } from '../core/Viewport';

/**
 * Blend modes for layer compositing
 */
export enum BlendMode {
  NORMAL = 'source-over',
  MULTIPLY = 'multiply',
  SCREEN = 'screen',
  OVERLAY = 'overlay',
  DARKEN = 'darken',
  LIGHTEN = 'lighten',
  COLOR_DODGE = 'color-dodge',
  COLOR_BURN = 'color-burn',
  HARD_LIGHT = 'hard-light',
  SOFT_LIGHT = 'soft-light',
  DIFFERENCE = 'difference',
  EXCLUSION = 'exclusion',
}

/**
 * Layer types
 */
export enum LayerType {
  IMAGE = 'image',
  TEXT = 'text',
  SHAPE = 'shape',
  GROUP = 'group',
}

/**
 * Base layer properties that can be serialized
 */
export interface LayerProperties {
  id: string;
  name: string;
  type: LayerType;
  position: { x: number; y: number };
  rotation: number;
  scale: { x: number; y: number };
  opacity: number;
  visible: boolean;
  locked: boolean;
  blendMode: BlendMode;
  zIndex: number;
}

/**
 * Base abstract class for all layers
 */
export abstract class Layer {
  // Core properties
  readonly id: string;
  name: string;
  abstract readonly type: LayerType;

  // Transform properties
  protected _position: Vector2;
  protected _rotation: number = 0; // radians
  protected _scale: Vector2;

  // Visual properties
  opacity: number = 1;
  visible: boolean = true;
  locked: boolean = false;
  blendMode: BlendMode = BlendMode.NORMAL;
  zIndex: number = 0;

  // Cached transform matrix
  private _transformMatrix: Matrix2D | null = null;
  private _transformDirty: boolean = true;

  // Cached bounds
  private _cachedBounds: BoundingBox | null = null;
  private _boundsDirty: boolean = true;

  // Offscreen canvas for caching
  private _cacheCanvas: HTMLCanvasElement | null = null;
  private _cacheDirty: boolean = true;
  private _cacheEnabled: boolean = false;

  constructor(id?: string, name?: string) {
    this.id = id || this._generateId();
    this.name = name || `Layer ${this.id.slice(0, 8)}`;
    this._position = Vector2.zero();
    this._scale = Vector2.one();
  }

  /**
   * Generate a unique ID for the layer
   */
  private _generateId(): string {
    return `layer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get/set position
   */
  get position(): Vector2 {
    return this._position.clone();
  }

  set position(value: Vector2) {
    this._position = value.clone();
    this._invalidateTransform();
  }

  /**
   * Get/set rotation (in radians)
   */
  get rotation(): number {
    return this._rotation;
  }

  set rotation(value: number) {
    this._rotation = value;
    this._invalidateTransform();
  }

  /**
   * Get/set scale
   */
  get scale(): Vector2 {
    return this._scale.clone();
  }

  set scale(value: Vector2) {
    this._scale = value.clone();
    this._invalidateTransform();
  }

  /**
   * Invalidate cached transform and bounds
   */
  protected _invalidateTransform(): void {
    this._transformDirty = true;
    this._boundsDirty = true;
    this._cacheDirty = true;
  }

  /**
   * Get the layer's transformation matrix
   */
  getTransformMatrix(): Matrix2D {
    if (this._transformDirty || !this._transformMatrix) {
      this._transformMatrix = Matrix2D.fromTRS(
        this._position,
        this._rotation,
        this._scale
      );
      this._transformDirty = false;
    }
    return this._transformMatrix;
  }

  /**
   * Get the layer's bounding box in world coordinates
   */
  getBounds(): BoundingBox {
    if (this._boundsDirty || !this._cachedBounds) {
      this._cachedBounds = this.calculateBounds();
      this._boundsDirty = false;
    }
    return this._cachedBounds;
  }

  /**
   * Calculate the layer's bounding box (to be implemented by subclasses)
   */
  protected abstract calculateBounds(): BoundingBox;

  /**
   * Check if a point (in world coordinates) hits this layer
   */
  hitTest(point: Vector2): boolean {
    if (!this.visible || this.locked) {
      return false;
    }

    const bounds = this.getBounds();
    if (!Geometry.pointInBoundingBox(point, bounds)) {
      return false;
    }

    // Transform point to local coordinates
    const inverse = this.getTransformMatrix().inverse();
    if (!inverse) return false;

    const localPoint = inverse.transformPoint(point);
    return this.hitTestLocal(localPoint);
  }

  /**
   * Hit test in local coordinates (to be implemented by subclasses)
   */
  protected abstract hitTestLocal(localPoint: Vector2): boolean;

  /**
   * Render the layer
   */
  render(ctx: CanvasRenderingContext2D, viewport: Viewport): void {
    if (!this.visible) return;

    ctx.save();

    // Apply layer transform
    const transform = this.getTransformMatrix();
    const matrix = transform.toDOMMatrix();
    ctx.setTransform(matrix);

    // Apply opacity
    ctx.globalAlpha = this.opacity;

    // Apply blend mode
    ctx.globalCompositeOperation = this.blendMode;

    // Render from cache if available and valid
    if (this._cacheEnabled && !this._cacheDirty && this._cacheCanvas) {
      ctx.drawImage(this._cacheCanvas, 0, 0);
    } else {
      // Render the layer content
      this.renderContent(ctx, viewport);

      // Update cache if enabled
      if (this._cacheEnabled) {
        this._updateCache(ctx);
      }
    }

    ctx.restore();
  }

  /**
   * Render the layer's content (to be implemented by subclasses)
   */
  protected abstract renderContent(ctx: CanvasRenderingContext2D, viewport: Viewport): void;

  /**
   * Update the layer cache
   */
  private _updateCache(_ctx: CanvasRenderingContext2D): void {
    const bounds = this.getBounds();

    if (!this._cacheCanvas) {
      this._cacheCanvas = document.createElement('canvas');
    }

    this._cacheCanvas.width = Math.ceil(bounds.width);
    this._cacheCanvas.height = Math.ceil(bounds.height);

    const cacheCtx = this._cacheCanvas.getContext('2d');
    if (!cacheCtx) return;

    cacheCtx.clearRect(0, 0, this._cacheCanvas.width, this._cacheCanvas.height);
    // Note: renderContent would need to be called with proper viewport
    // This is a simplified version
    this._cacheDirty = false;
  }

  /**
   * Enable/disable layer caching
   */
  setCacheEnabled(enabled: boolean): void {
    this._cacheEnabled = enabled;
    if (!enabled && this._cacheCanvas) {
      this._cacheCanvas = null;
    }
  }

  /**
   * Invalidate the layer cache
   */
  invalidateCache(): void {
    this._cacheDirty = true;
  }

  /**
   * Translate the layer by a delta
   */
  translate(delta: Vector2): void {
    this.position = this._position.add(delta);
  }

  /**
   * Rotate the layer by an angle (in radians)
   */
  rotate(angle: number): void {
    this.rotation = this._rotation + angle;
  }

  /**
   * Scale the layer by a factor
   */
  scaleBy(factor: Vector2 | number): void {
    if (typeof factor === 'number') {
      this.scale = this._scale.multiply(factor);
    } else {
      this.scale = new Vector2(this._scale.x * factor.x, this._scale.y * factor.y);
    }
  }

  /**
   * Clone the layer (to be implemented by subclasses)
   */
  abstract clone(): Layer;

  /**
   * Serialize the layer to JSON
   */
  toJSON(): LayerProperties & Record<string, any> {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      position: this._position.toObject(),
      rotation: this._rotation,
      scale: this._scale.toObject(),
      opacity: this.opacity,
      visible: this.visible,
      locked: this.locked,
      blendMode: this.blendMode,
      zIndex: this.zIndex,
    };
  }

  /**
   * Restore layer properties from JSON
   */
  fromJSON(data: Partial<LayerProperties>): void {
    if (data.name !== undefined) this.name = data.name;
    if (data.position !== undefined) this._position = Vector2.from(data.position);
    if (data.rotation !== undefined) this._rotation = data.rotation;
    if (data.scale !== undefined) this._scale = Vector2.from(data.scale);
    if (data.opacity !== undefined) this.opacity = data.opacity;
    if (data.visible !== undefined) this.visible = data.visible;
    if (data.locked !== undefined) this.locked = data.locked;
    if (data.blendMode !== undefined) this.blendMode = data.blendMode;
    if (data.zIndex !== undefined) this.zIndex = data.zIndex;

    this._invalidateTransform();
  }

  /**
   * Dispose of layer resources
   */
  dispose(): void {
    this._cacheCanvas = null;
  }

  /**
   * Get a string representation of the layer
   */
  toString(): string {
    return `${this.type}Layer(${this.name})`;
  }
}
