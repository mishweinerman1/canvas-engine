import { Layer, LayerType, LayerProperties } from './Layer';
import { Vector2 } from '../math/Vector2';
import { BoundingBox, Geometry } from '../math/Geometry';
import { Viewport } from '../core/Viewport';

/**
 * Image filters that can be applied
 */
export interface ImageFilters {
  brightness?: number; // -100 to 100
  contrast?: number;   // -100 to 100
  saturation?: number; // -100 to 100
  blur?: number;       // 0 to 20
  hue?: number;        // 0 to 360
}

/**
 * Image layer properties for serialization
 */
export interface ImageLayerProperties extends LayerProperties {
  src: string;
  width: number;
  height: number;
  cropRect: BoundingBox | null;
  filters: ImageFilters;
}

/**
 * Image layer with editing capabilities
 */
export class ImageLayer extends Layer {
  readonly type = LayerType.IMAGE;

  private _image: HTMLImageElement | ImageBitmap | null = null;
  private _imageWidth: number = 0;
  private _imageHeight: number = 0;
  private _src: string = '';

  // Image editing
  cropRect: BoundingBox | null = null;
  filters: ImageFilters = {};

  // Loading state
  private _isLoading: boolean = false;
  private _loadError: Error | null = null;

  constructor(id?: string, name?: string) {
    super(id, name || 'Image');
  }

  /**
   * Get the image source
   */
  get src(): string {
    return this._src;
  }

  /**
   * Get the image
   */
  get image(): HTMLImageElement | ImageBitmap | null {
    return this._image;
  }

  /**
   * Get the original image dimensions
   */
  get imageWidth(): number {
    return this._imageWidth;
  }

  get imageHeight(): number {
    return this._imageHeight;
  }

  /**
   * Check if image is loading
   */
  get isLoading(): boolean {
    return this._isLoading;
  }

  /**
   * Get load error if any
   */
  get loadError(): Error | null {
    return this._loadError;
  }

  /**
   * Load an image from a URL
   */
  async loadImage(src: string): Promise<void> {
    this._isLoading = true;
    this._loadError = null;
    this._src = src;

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // For CORS support

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
        img.src = src;
      });

      this._image = img;
      this._imageWidth = img.width;
      this._imageHeight = img.height;

      this._invalidateTransform();
      this._isLoading = false;
    } catch (error) {
      this._loadError = error as Error;
      this._isLoading = false;
      throw error;
    }
  }

  /**
   * Load an image from a File object
   */
  async loadImageFromFile(file: File): Promise<void> {
    const reader = new FileReader();

    return new Promise((resolve, reject) => {
      reader.onload = async (e) => {
        try {
          await this.loadImage(e.target!.result as string);
          resolve();
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Set the image directly
   */
  setImage(image: HTMLImageElement | ImageBitmap): void {
    this._image = image;
    this._imageWidth = 'width' in image ? image.width : (image as ImageBitmap).width;
    this._imageHeight = 'height' in image ? image.height : (image as ImageBitmap).height;
    this._invalidateTransform();
  }

  /**
   * Apply a crop to the image
   */
  applyCrop(rect: BoundingBox): void {
    // Clamp crop rect to image bounds
    this.cropRect = {
      x: Math.max(0, Math.min(rect.x, this._imageWidth)),
      y: Math.max(0, Math.min(rect.y, this._imageHeight)),
      width: Math.max(0, Math.min(rect.width, this._imageWidth - rect.x)),
      height: Math.max(0, Math.min(rect.height, this._imageHeight - rect.y)),
    };

    this._invalidateTransform();
    this.invalidateCache();
  }

  /**
   * Clear the crop
   */
  clearCrop(): void {
    this.cropRect = null;
    this._invalidateTransform();
    this.invalidateCache();
  }

  /**
   * Apply a filter
   */
  applyFilter(filterType: keyof ImageFilters, value: number): void {
    this.filters[filterType] = value;
    this.invalidateCache();
  }

  /**
   * Clear all filters
   */
  clearFilters(): void {
    this.filters = {};
    this.invalidateCache();
  }

  /**
   * Get the display dimensions (accounting for crop)
   */
  getDisplayDimensions(): { width: number; height: number } {
    if (this.cropRect) {
      return {
        width: this.cropRect.width,
        height: this.cropRect.height,
      };
    }
    return {
      width: this._imageWidth,
      height: this._imageHeight,
    };
  }

  /**
   * Calculate bounds
   */
  protected calculateBounds(): BoundingBox {
    const { width, height } = this.getDisplayDimensions();

    // Get corners in local space
    const corners = [
      new Vector2(0, 0),
      new Vector2(width, 0),
      new Vector2(width, height),
      new Vector2(0, height),
    ];

    // Transform corners to world space
    const transform = this.getTransformMatrix();
    const transformedCorners = corners.map((corner) => transform.transformPoint(corner));

    // Find bounding box of transformed corners
    const xs = transformedCorners.map((c) => c.x);
    const ys = transformedCorners.map((c) => c.y);

    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  /**
   * Hit test in local coordinates
   */
  protected hitTestLocal(localPoint: Vector2): boolean {
    const { width, height } = this.getDisplayDimensions();

    return (
      localPoint.x >= 0 &&
      localPoint.x <= width &&
      localPoint.y >= 0 &&
      localPoint.y <= height
    );
  }

  /**
   * Render the image
   */
  protected renderContent(ctx: CanvasRenderingContext2D, viewport: Viewport): void {
    if (!this._image) return;

    const { width, height } = this.getDisplayDimensions();

    // Apply filters
    if (Object.keys(this.filters).length > 0) {
      ctx.filter = this._buildFilterString();
    }

    // Draw the image
    if (this.cropRect) {
      // Draw cropped image
      ctx.drawImage(
        this._image,
        this.cropRect.x,
        this.cropRect.y,
        this.cropRect.width,
        this.cropRect.height,
        0,
        0,
        width,
        height
      );
    } else {
      // Draw full image
      ctx.drawImage(this._image, 0, 0, width, height);
    }

    // Reset filter
    ctx.filter = 'none';
  }

  /**
   * Build CSS filter string from filters object
   */
  private _buildFilterString(): string {
    const filters: string[] = [];

    if (this.filters.brightness !== undefined) {
      const value = 100 + this.filters.brightness;
      filters.push(`brightness(${value}%)`);
    }

    if (this.filters.contrast !== undefined) {
      const value = 100 + this.filters.contrast;
      filters.push(`contrast(${value}%)`);
    }

    if (this.filters.saturation !== undefined) {
      const value = 100 + this.filters.saturation;
      filters.push(`saturate(${value}%)`);
    }

    if (this.filters.blur !== undefined && this.filters.blur > 0) {
      filters.push(`blur(${this.filters.blur}px)`);
    }

    if (this.filters.hue !== undefined) {
      filters.push(`hue-rotate(${this.filters.hue}deg)`);
    }

    return filters.length > 0 ? filters.join(' ') : 'none';
  }

  /**
   * Export the edited image as a blob
   */
  async exportImage(format: 'png' | 'jpeg' | 'webp' = 'png', quality: number = 0.92): Promise<Blob> {
    const { width, height } = this.getDisplayDimensions();

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }

    // Render the image with filters
    if (Object.keys(this.filters).length > 0) {
      ctx.filter = this._buildFilterString();
    }

    if (this.cropRect && this._image) {
      ctx.drawImage(
        this._image,
        this.cropRect.x,
        this.cropRect.y,
        this.cropRect.width,
        this.cropRect.height,
        0,
        0,
        width,
        height
      );
    } else if (this._image) {
      ctx.drawImage(this._image, 0, 0, width, height);
    }

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to export image'));
          }
        },
        `image/${format}`,
        quality
      );
    });
  }

  /**
   * Clone the layer
   */
  clone(): ImageLayer {
    const cloned = new ImageLayer(undefined, `${this.name} Copy`);

    // Copy base properties
    cloned.fromJSON(this.toJSON());

    // Copy image-specific properties
    if (this._image) {
      cloned.setImage(this._image);
    }
    cloned._src = this._src;
    cloned.cropRect = this.cropRect ? { ...this.cropRect } : null;
    cloned.filters = { ...this.filters };

    return cloned;
  }

  /**
   * Serialize to JSON
   */
  toJSON(): ImageLayerProperties {
    return {
      ...super.toJSON(),
      src: this._src,
      width: this._imageWidth,
      height: this._imageHeight,
      cropRect: this.cropRect,
      filters: { ...this.filters },
    };
  }

  /**
   * Restore from JSON
   */
  override fromJSON(data: Partial<ImageLayerProperties>): void {
    super.fromJSON(data);

    if (data.src) {
      this.loadImage(data.src).catch(console.error);
    }

    if (data.cropRect !== undefined) {
      this.cropRect = data.cropRect;
    }

    if (data.filters !== undefined) {
      this.filters = { ...data.filters };
    }
  }

  /**
   * Dispose of resources
   */
  override dispose(): void {
    super.dispose();
    this._image = null;
  }
}
