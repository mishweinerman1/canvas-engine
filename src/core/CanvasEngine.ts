import { Viewport } from './Viewport';
import { Renderer, RendererOptions } from './Renderer';
import { EventSystem, CanvasEvent } from './EventSystem';
import { LayerManager } from '../layers/LayerManager';
import { Layer } from '../layers/Layer';
import { GridSystem, GridOptions } from '../grid/GridSystem';
import { Vector2 } from '../math/Vector2';

/**
 * Main canvas engine class that orchestrates all components
 */
export class CanvasEngine {
  // Core components
  private canvas: HTMLCanvasElement;
  private viewport: Viewport;
  private renderer: Renderer;
  private eventSystem: EventSystem;
  private layerManager: LayerManager;
  private gridSystem: GridSystem;

  // State (for future use)
  // private isInitialized: boolean = false;

  constructor(canvasElement: HTMLCanvasElement | string, options?: {
    rendererOptions?: RendererOptions;
    gridOptions?: GridOptions;
    enableEventHistory?: boolean;
  }) {
    // Get canvas element
    if (typeof canvasElement === 'string') {
      const element = document.getElementById(canvasElement);
      if (!element || !(element instanceof HTMLCanvasElement)) {
        throw new Error(`Canvas element with id "${canvasElement}" not found`);
      }
      this.canvas = element;
    } else {
      this.canvas = canvasElement;
    }

    // Initialize event system
    this.eventSystem = new EventSystem({
      enableHistory: options?.enableEventHistory ?? false,
    });

    // Initialize viewport
    this.viewport = new Viewport(
      this.canvas.clientWidth,
      this.canvas.clientHeight
    );

    // Initialize renderer
    this.renderer = new Renderer(
      this.canvas,
      this.viewport,
      this.eventSystem,
      options?.rendererOptions
    );

    // Initialize layer manager
    this.layerManager = new LayerManager(this.eventSystem);

    // Initialize grid system
    this.gridSystem = new GridSystem(this.eventSystem, options?.gridOptions);
    this.renderer.setGridSystem(this.gridSystem);

    // Setup event listeners
    this._setupEventListeners();
  }

  /**
   * Setup internal event listeners
   */
  private _setupEventListeners(): void {
    // Listen to viewport changes to trigger re-render
    this.eventSystem.on(CanvasEvent.VIEWPORT_CHANGED, () => {
      this.renderer.markDirty();
    });

    // Listen to layer changes to trigger re-render
    this.eventSystem.on(CanvasEvent.LAYER_ADDED, () => {
      this.renderer.markDirty();
    });

    this.eventSystem.on(CanvasEvent.LAYER_REMOVED, () => {
      this.renderer.markDirty();
    });

    this.eventSystem.on(CanvasEvent.LAYER_UPDATED, () => {
      this.renderer.markDirty();
    });

    this.eventSystem.on(CanvasEvent.LAYER_REORDERED, () => {
      this.renderer.markDirty();
    });

    // Listen to grid changes
    this.eventSystem.on(CanvasEvent.GRID_TOGGLED, () => {
      this.renderer.markDirty();
    });

    this.eventSystem.on(CanvasEvent.GRID_SIZE_CHANGED, () => {
      this.renderer.markDirty();
    });

    // Handle window resize
    window.addEventListener('resize', this._handleResize.bind(this));
  }

  /**
   * Handle window resize
   */
  private _handleResize(): void {
    this.renderer.resize();
  }

  /**
   * Get the viewport
   */
  getViewport(): Viewport {
    return this.viewport;
  }

  /**
   * Get the renderer
   */
  getRenderer(): Renderer {
    return this.renderer;
  }

  /**
   * Get the event system
   */
  getEventSystem(): EventSystem {
    return this.eventSystem;
  }

  /**
   * Get the layer manager
   */
  getLayerManager(): LayerManager {
    return this.layerManager;
  }

  /**
   * Get the grid system
   */
  getGridSystem(): GridSystem {
    return this.gridSystem;
  }

  /**
   * Get the canvas element
   */
  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Add a layer
   */
  addLayer(layer: Layer): void {
    this.layerManager.addLayer(layer);
  }

  /**
   * Remove a layer
   */
  removeLayer(layerId: string): Layer | null {
    return this.layerManager.removeLayer(layerId);
  }

  /**
   * Get all layers
   */
  getLayers(): Layer[] {
    return this.layerManager.getAllLayers();
  }

  /**
   * Get selected layers
   */
  getSelectedLayers(): Layer[] {
    return this.layerManager.getSelectedLayers();
  }

  /**
   * Get layer at point (world coordinates)
   */
  getLayerAtPoint(worldPoint: Vector2): Layer | null {
    return this.layerManager.getLayerAtPoint(worldPoint);
  }

  /**
   * Get layer at screen point
   */
  getLayerAtScreenPoint(screenPoint: Vector2): Layer | null {
    const worldPoint = this.viewport.screenToWorld(screenPoint);
    return this.getLayerAtPoint(worldPoint);
  }

  /**
   * Convert screen coordinates to world coordinates
   */
  screenToWorld(screenPoint: Vector2): Vector2 {
    return this.viewport.screenToWorld(screenPoint);
  }

  /**
   * Convert world coordinates to screen coordinates
   */
  worldToScreen(worldPoint: Vector2): Vector2 {
    return this.viewport.worldToScreen(worldPoint);
  }

  /**
   * Render a single frame
   */
  render(): void {
    const layers = this.layerManager.getLayersSortedByZIndex();
    const selectedLayers = this.layerManager.getSelectedLayers();
    this.renderer.render(layers, selectedLayers);
  }

  /**
   * Start continuous rendering
   */
  startRenderLoop(): void {
    this.renderer.startRenderLoop(() => ({
      layers: this.layerManager.getLayersSortedByZIndex(),
      selectedLayers: this.layerManager.getSelectedLayers(),
    }));
  }

  /**
   * Stop continuous rendering
   */
  stopRenderLoop(): void {
    this.renderer.stopRenderLoop();
  }

  /**
   * Reset the viewport to default
   */
  resetViewport(): void {
    this.viewport.reset();
    this.renderer.markDirty();
  }

  /**
   * Fit all layers in view
   */
  fitToView(padding: number = 50): void {
    const layers = this.layerManager.getVisibleLayers();

    if (layers.length === 0) {
      this.resetViewport();
      return;
    }

    const bounds = layers.map((layer) => layer.getBounds());
    const unionBounds = bounds.reduce((acc, bound) => {
      if (!acc) return bound;

      return {
        x: Math.min(acc.x, bound.x),
        y: Math.min(acc.y, bound.y),
        width: Math.max(acc.x + acc.width, bound.x + bound.width) - Math.min(acc.x, bound.x),
        height: Math.max(acc.y + acc.height, bound.y + bound.height) - Math.min(acc.y, bound.y),
      };
    });

    this.viewport.fitBounds(unionBounds, padding);
    this.renderer.markDirty();
  }

  /**
   * Export canvas to image
   */
  async exportToImage(
    format: 'png' | 'jpeg' | 'webp' = 'png',
    quality: number = 0.92
  ): Promise<Blob> {
    return this.renderer.exportToImage(format, quality);
  }

  /**
   * Export to data URL
   */
  exportToDataURL(format: 'png' | 'jpeg' | 'webp' = 'png', quality: number = 0.92): string {
    return this.renderer.exportToDataURL(format, quality);
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): { fps: number; frameTime: number } {
    return {
      fps: this.renderer.getFPS(),
      frameTime: this.renderer.getLastFrameTime(),
    };
  }

  /**
   * Serialize the entire canvas state to JSON
   */
  toJSON(): any {
    return {
      viewport: {
        zoom: this.viewport.zoom,
        pan: this.viewport.pan.toObject(),
      },
      grid: this.gridSystem.toJSON(),
      layers: this.layerManager.toJSON(),
    };
  }

  /**
   * Restore canvas state from JSON
   */
  fromJSON(data: any): void {
    // Note: This is a simplified version
    // A full implementation would need to reconstruct layer instances

    if (data.viewport) {
      if (data.viewport.zoom !== undefined) {
        this.viewport.zoom = data.viewport.zoom;
      }
      if (data.viewport.pan !== undefined) {
        this.viewport.pan = Vector2.from(data.viewport.pan);
      }
    }

    if (data.grid) {
      this.gridSystem.fromJSON(data.grid);
    }

    this.renderer.markDirty();
  }

  /**
   * Clear all layers
   */
  clear(): void {
    this.layerManager.removeAllLayers();
    this.renderer.markDirty();
  }

  /**
   * Dispose of all resources
   */
  dispose(): void {
    this.stopRenderLoop();
    this.layerManager.dispose();
    this.viewport.dispose();
    this.renderer.dispose();
    this.eventSystem.dispose();

    // Remove event listeners
    window.removeEventListener('resize', this._handleResize.bind(this));
  }
}
