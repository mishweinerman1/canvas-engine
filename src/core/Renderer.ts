import { Viewport } from './Viewport';
import { Layer } from '../layers/Layer';
import { GridSystem } from '../grid/GridSystem';
import { BoundingBox, Geometry } from '../math/Geometry';
import { Vector2 } from '../math/Vector2';
import { EventSystem, CanvasEvent } from './EventSystem';

/**
 * Renderer configuration options
 */
export interface RendererOptions {
  backgroundColor?: string;
  enableAntialiasing?: boolean;
  pixelRatio?: number;
}

/**
 * Renderer handles canvas rendering with viewport culling and optimizations
 */
export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private viewport: Viewport;
  private gridSystem: GridSystem | null = null;
  private eventSystem: EventSystem;

  // Render settings
  backgroundColor: string = '#1e1e1e';
  enableAntialiasing: boolean = true;
  pixelRatio: number;

  // Performance tracking
  private lastFrameTime: number = 0;
  private frameCount: number = 0;
  private fps: number = 0;
  private fpsUpdateInterval: number = 500; // ms
  private lastFpsUpdate: number = 0;

  // Dirty rect tracking (for optimizations - future use)
  private dirtyRects: BoundingBox[] = [];
  // private _fullRedraw: boolean = true;

  // Animation frame ID
  private animationFrameId: number | null = null;
  private isRendering: boolean = false;

  constructor(
    canvas: HTMLCanvasElement,
    viewport: Viewport,
    eventSystem: EventSystem,
    options?: RendererOptions
  ) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.eventSystem = eventSystem;

    const ctx = canvas.getContext('2d', {
      alpha: false,
      desynchronized: true, // Better performance
    });

    if (!ctx) {
      throw new Error('Failed to get 2D context from canvas');
    }

    this.ctx = ctx;

    // Apply options
    if (options) {
      if (options.backgroundColor !== undefined) {
        this.backgroundColor = options.backgroundColor;
      }
      if (options.enableAntialiasing !== undefined) {
        this.enableAntialiasing = options.enableAntialiasing;
      }
      if (options.pixelRatio !== undefined) {
        this.pixelRatio = options.pixelRatio;
      } else {
        this.pixelRatio = window.devicePixelRatio || 1;
      }
    } else {
      this.pixelRatio = window.devicePixelRatio || 1;
    }

    this._setupCanvas();
  }

  /**
   * Setup canvas with proper dimensions and settings
   */
  private _setupCanvas(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    // Set actual size in memory (scaled by pixel ratio)
    this.canvas.width = width * this.pixelRatio;
    this.canvas.height = height * this.pixelRatio;

    // Update viewport size
    this.viewport.setCanvasSize(width, height);

    // Scale context to match pixel ratio
    this.ctx.scale(this.pixelRatio, this.pixelRatio);

    // Set image smoothing
    this.ctx.imageSmoothingEnabled = this.enableAntialiasing;
    this.ctx.imageSmoothingQuality = 'high';
  }

  /**
   * Resize the canvas
   */
  resize(width?: number, height?: number): void {
    if (width !== undefined && height !== undefined) {
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
    }

    this._setupCanvas();
    this.markDirty();
  }

  /**
   * Set the grid system
   */
  setGridSystem(gridSystem: GridSystem): void {
    this.gridSystem = gridSystem;
  }

  /**
   * Mark the entire canvas as dirty (needs full redraw)
   */
  markDirty(): void {
    // this._fullRedraw = true;
  }

  /**
   * Mark a specific area as dirty
   */
  markAreaDirty(bounds: BoundingBox): void {
    this.dirtyRects.push(bounds);
  }

  /**
   * Clear the canvas
   */
  clear(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    // Clear with background color
    this.ctx.fillStyle = this.backgroundColor;
    this.ctx.fillRect(0, 0, width, height);
  }

  /**
   * Perform viewport culling - return only visible layers
   */
  cullLayers(layers: Layer[]): Layer[] {
    const viewportBounds = this.viewport.getVisibleBounds();

    // Expand viewport bounds slightly to include partially visible layers
    const expandedBounds = Geometry.expandBoundingBox(viewportBounds, 100);

    return layers.filter((layer) => {
      if (!layer.visible) return false;

      const layerBounds = layer.getBounds();
      return Geometry.boundingBoxesIntersect(expandedBounds, layerBounds);
    });
  }

  /**
   * Render all layers
   */
  renderLayers(layers: Layer[]): void {
    if (layers.length === 0) return;

    // Cull invisible layers
    const visibleLayers = this.cullLayers(layers);

    // Render each visible layer
    for (const layer of visibleLayers) {
      this.ctx.save();

      // Apply viewport transform
      const viewportMatrix = this.viewport.getTransformMatrix();
      this.ctx.setTransform(viewportMatrix.toDOMMatrix());

      // Render the layer
      layer.render(this.ctx, this.viewport);

      this.ctx.restore();
    }
  }

  /**
   * Render selection handles for selected layers
   */
  renderSelectionHandles(selectedLayers: Layer[]): void {
    if (selectedLayers.length === 0) return;

    this.ctx.save();

    // Apply viewport transform
    const viewportMatrix = this.viewport.getTransformMatrix();
    this.ctx.setTransform(viewportMatrix.toDOMMatrix());

    for (const layer of selectedLayers) {
      const bounds = layer.getBounds();

      // Draw selection box
      this.ctx.strokeStyle = '#00aaff';
      this.ctx.lineWidth = 2 / this.viewport.zoom; // Keep line width constant in screen space
      this.ctx.setLineDash([5 / this.viewport.zoom, 5 / this.viewport.zoom]);

      this.ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

      // Draw corner handles
      const handleSize = 8 / this.viewport.zoom;
      const corners = Geometry.getBoundingBoxCorners(bounds);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.strokeStyle = '#00aaff';
      this.ctx.lineWidth = 1 / this.viewport.zoom;
      this.ctx.setLineDash([]);

      for (const corner of corners) {
        this.ctx.fillRect(
          corner.x - handleSize / 2,
          corner.y - handleSize / 2,
          handleSize,
          handleSize
        );
        this.ctx.strokeRect(
          corner.x - handleSize / 2,
          corner.y - handleSize / 2,
          handleSize,
          handleSize
        );
      }
    }

    this.ctx.restore();
  }

  /**
   * Render the grid
   */
  renderGrid(): void {
    if (!this.gridSystem || !this.gridSystem.visible) return;

    this.ctx.save();

    // Apply viewport transform
    const viewportMatrix = this.viewport.getTransformMatrix();
    this.ctx.setTransform(viewportMatrix.toDOMMatrix());

    // Render grid
    this.gridSystem.render(this.ctx, this.viewport);

    this.ctx.restore();
  }

  /**
   * Render a single frame
   */
  render(layers: Layer[], selectedLayers?: Layer[]): void {
    const startTime = performance.now();

    // Clear canvas
    this.clear();

    // Render grid
    this.renderGrid();

    // Render layers
    this.renderLayers(layers);

    // Render selection handles
    if (selectedLayers && selectedLayers.length > 0) {
      this.renderSelectionHandles(selectedLayers);
    }

    // Emit render event
    this.eventSystem.emit(CanvasEvent.CANVAS_RENDERED);

    // Update performance metrics
    this._updatePerformanceMetrics(startTime);

    // Reset dirty state
    // this._fullRedraw = false;
    this.dirtyRects = [];
  }

  /**
   * Start the render loop
   */
  startRenderLoop(getRenderData: () => { layers: Layer[]; selectedLayers: Layer[] }): void {
    if (this.isRendering) return;

    this.isRendering = true;

    const renderFrame = (): void => {
      if (!this.isRendering) return;

      // Update viewport (for momentum, animations, etc.)
      this.viewport.update();

      // Get render data
      const { layers, selectedLayers } = getRenderData();

      // Render frame
      this.render(layers, selectedLayers);

      // Request next frame
      this.animationFrameId = requestAnimationFrame(renderFrame);
    };

    renderFrame();
  }

  /**
   * Stop the render loop
   */
  stopRenderLoop(): void {
    this.isRendering = false;

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Update performance metrics
   */
  private _updatePerformanceMetrics(startTime: number): void {
    this.lastFrameTime = performance.now() - startTime;
    this.frameCount++;

    const now = performance.now();
    if (now - this.lastFpsUpdate >= this.fpsUpdateInterval) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsUpdate));
      this.frameCount = 0;
      this.lastFpsUpdate = now;
    }
  }

  /**
   * Get current FPS
   */
  getFPS(): number {
    return this.fps;
  }

  /**
   * Get last frame time in milliseconds
   */
  getLastFrameTime(): number {
    return this.lastFrameTime;
  }

  /**
   * Export canvas to image
   */
  async exportToImage(
    format: 'png' | 'jpeg' | 'webp' = 'png',
    quality: number = 0.92
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      this.canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to export canvas'));
          }
        },
        `image/${format}`,
        quality
      );
    });
  }

  /**
   * Export canvas to data URL
   */
  exportToDataURL(format: 'png' | 'jpeg' | 'webp' = 'png', quality: number = 0.92): string {
    return this.canvas.toDataURL(`image/${format}`, quality);
  }

  /**
   * Take a screenshot of a specific area
   */
  async screenshotArea(bounds: BoundingBox): Promise<Blob> {
    // Convert world bounds to screen bounds
    const topLeft = this.viewport.worldToScreen(new Vector2(bounds.x, bounds.y));
    const bottomRight = this.viewport.worldToScreen(
      new Vector2(bounds.x + bounds.width, bounds.y + bounds.height)
    );

    const width = bottomRight.x - topLeft.x;
    const height = bottomRight.y - topLeft.y;

    // Create temporary canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width * this.pixelRatio;
    tempCanvas.height = height * this.pixelRatio;

    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) {
      throw new Error('Failed to create temporary canvas context');
    }

    tempCtx.scale(this.pixelRatio, this.pixelRatio);

    // Draw the area from the main canvas
    tempCtx.drawImage(
      this.canvas,
      topLeft.x * this.pixelRatio,
      topLeft.y * this.pixelRatio,
      width * this.pixelRatio,
      height * this.pixelRatio,
      0,
      0,
      width,
      height
    );

    return new Promise((resolve, reject) => {
      tempCanvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to create screenshot'));
          }
        },
        'image/png'
      );
    });
  }

  /**
   * Get canvas element
   */
  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Get rendering context
   */
  getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.stopRenderLoop();
  }
}
