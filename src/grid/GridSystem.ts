import { Vector2 } from '../math/Vector2';
import { Geometry, BoundingBox } from '../math/Geometry';
import { Viewport } from '../core/Viewport';
import { EventSystem, CanvasEvent, GridEventData } from '../core/EventSystem';

/**
 * Grid configuration options
 */
export interface GridOptions {
  size?: number;
  subDivisions?: number;
  visible?: boolean;
  snapEnabled?: boolean;
  snapTolerance?: number;
  majorLineColor?: string;
  minorLineColor?: string;
  majorLineWidth?: number;
  minorLineWidth?: number;
}

/**
 * Grid system for visual grid and snap-to-grid functionality
 */
export class GridSystem {
  // Grid properties
  private _size: number = 16;
  private _subDivisions: number = 4;
  private _visible: boolean = true;
  private _snapEnabled: boolean = true;
  private _snapTolerance: number = 8; // pixels

  // Visual properties
  majorLineColor: string = 'rgba(255, 255, 255, 0.15)';
  minorLineColor: string = 'rgba(255, 255, 255, 0.05)';
  majorLineWidth: number = 1;
  minorLineWidth: number = 1;

  // Event system
  private eventSystem: EventSystem;

  constructor(eventSystem: EventSystem, options?: GridOptions) {
    this.eventSystem = eventSystem;

    if (options) {
      this.applyOptions(options);
    }
  }

  /**
   * Apply grid options
   */
  applyOptions(options: GridOptions): void {
    if (options.size !== undefined) this._size = options.size;
    if (options.subDivisions !== undefined) this._subDivisions = options.subDivisions;
    if (options.visible !== undefined) this._visible = options.visible;
    if (options.snapEnabled !== undefined) this._snapEnabled = options.snapEnabled;
    if (options.snapTolerance !== undefined) this._snapTolerance = options.snapTolerance;
    if (options.majorLineColor !== undefined) this.majorLineColor = options.majorLineColor;
    if (options.minorLineColor !== undefined) this.minorLineColor = options.minorLineColor;
    if (options.majorLineWidth !== undefined) this.majorLineWidth = options.majorLineWidth;
    if (options.minorLineWidth !== undefined) this.minorLineWidth = options.minorLineWidth;
  }

  /**
   * Get/set grid size
   */
  get size(): number {
    return this._size;
  }

  set size(value: number) {
    if (value <= 0) {
      console.warn('Grid size must be positive');
      return;
    }

    this._size = value;

    this.eventSystem.emit<GridEventData>(CanvasEvent.GRID_SIZE_CHANGED, {
      size: value,
    });
  }

  /**
   * Get/set sub-divisions
   */
  get subDivisions(): number {
    return this._subDivisions;
  }

  set subDivisions(value: number) {
    this._subDivisions = Math.max(1, Math.floor(value));
  }

  /**
   * Get/set visibility
   */
  get visible(): boolean {
    return this._visible;
  }

  set visible(value: boolean) {
    this._visible = value;

    this.eventSystem.emit<GridEventData>(CanvasEvent.GRID_TOGGLED, {
      visible: value,
    });
  }

  /**
   * Toggle visibility
   */
  toggleVisibility(): void {
    this.visible = !this._visible;
  }

  /**
   * Get/set snap enabled
   */
  get snapEnabled(): boolean {
    return this._snapEnabled;
  }

  set snapEnabled(value: boolean) {
    this._snapEnabled = value;

    this.eventSystem.emit<GridEventData>(CanvasEvent.GRID_SNAP_TOGGLED, {
      snapEnabled: value,
    });
  }

  /**
   * Toggle snap
   */
  toggleSnap(): void {
    this.snapEnabled = !this._snapEnabled;
  }

  /**
   * Get/set snap tolerance (in screen pixels)
   */
  get snapTolerance(): number {
    return this._snapTolerance;
  }

  set snapTolerance(value: number) {
    this._snapTolerance = Math.max(0, value);
  }

  /**
   * Get the minor grid size
   */
  getMinorGridSize(): number {
    return this._size / this._subDivisions;
  }

  /**
   * Snap a point to the grid
   */
  snapPoint(point: Vector2, useMinorGrid: boolean = false): Vector2 {
    if (!this._snapEnabled) {
      return point;
    }

    const gridSize = useMinorGrid ? this.getMinorGridSize() : this._size;

    return new Vector2(
      Geometry.snapToGrid(point.x, gridSize),
      Geometry.snapToGrid(point.y, gridSize)
    );
  }

  /**
   * Snap a point with tolerance check
   * Returns the snapped point if within tolerance, otherwise returns the original point
   */
  snapPointWithTolerance(
    point: Vector2,
    viewport: Viewport,
    useMinorGrid: boolean = false
  ): Vector2 {
    if (!this._snapEnabled) {
      return point;
    }

    const snapped = this.snapPoint(point, useMinorGrid);

    // Convert snap tolerance from screen pixels to world units
    const toleranceInWorld = this._snapTolerance / viewport.zoom;

    // Check if within tolerance
    if (point.distance(snapped) <= toleranceInWorld) {
      return snapped;
    }

    return point;
  }

  /**
   * Snap a bounding box to the grid
   */
  snapBoundingBox(box: BoundingBox, useMinorGrid: boolean = false): BoundingBox {
    if (!this._snapEnabled) {
      return box;
    }

    const topLeft = this.snapPoint(new Vector2(box.x, box.y), useMinorGrid);

    return {
      x: topLeft.x,
      y: topLeft.y,
      width: box.width,
      height: box.height,
    };
  }

  /**
   * Snap a value to the grid
   */
  snapValue(value: number, useMinorGrid: boolean = false): number {
    if (!this._snapEnabled) {
      return value;
    }

    const gridSize = useMinorGrid ? this.getMinorGridSize() : this._size;
    return Geometry.snapToGrid(value, gridSize);
  }

  /**
   * Render the grid
   */
  render(ctx: CanvasRenderingContext2D, viewport: Viewport): void {
    if (!this._visible) return;

    ctx.save();

    // Get visible bounds in world coordinates
    const bounds = viewport.getVisibleBounds();

    // Expand bounds slightly to ensure grid lines at edges
    const expandedBounds = Geometry.expandBoundingBox(bounds, this._size * 2);

    // Calculate grid line positions
    const minorGridSize = this.getMinorGridSize();

    // Determine which grid lines to draw based on zoom level
    const shouldDrawMinor = viewport.zoom >= 0.5; // Don't draw minor lines when zoomed out too much
    const shouldDrawMajor = viewport.zoom >= 0.1; // Don't draw any grid when extremely zoomed out

    if (!shouldDrawMajor) {
      ctx.restore();
      return;
    }

    // Draw minor grid lines
    if (shouldDrawMinor && this._subDivisions > 1) {
      this._drawGridLines(ctx, expandedBounds, minorGridSize, this.minorLineColor, this.minorLineWidth);
    }

    // Draw major grid lines
    this._drawGridLines(ctx, expandedBounds, this._size, this.majorLineColor, this.majorLineWidth);

    ctx.restore();
  }

  /**
   * Draw grid lines
   */
  private _drawGridLines(
    ctx: CanvasRenderingContext2D,
    bounds: BoundingBox,
    gridSize: number,
    color: string,
    lineWidth: number
  ): void {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();

    // Calculate start positions (snap to grid)
    const startX = Math.floor(bounds.x / gridSize) * gridSize;
    const startY = Math.floor(bounds.y / gridSize) * gridSize;

    // Draw vertical lines
    for (let x = startX; x <= bounds.x + bounds.width; x += gridSize) {
      ctx.moveTo(x, bounds.y);
      ctx.lineTo(x, bounds.y + bounds.height);
    }

    // Draw horizontal lines
    for (let y = startY; y <= bounds.y + bounds.height; y += gridSize) {
      ctx.moveTo(bounds.x, y);
      ctx.lineTo(bounds.x + bounds.width, y);
    }

    ctx.stroke();
  }

  /**
   * Get the nearest grid point to a given point
   */
  getNearestGridPoint(point: Vector2, useMinorGrid: boolean = false): Vector2 {
    return this.snapPoint(point, useMinorGrid);
  }

  /**
   * Get all grid points within a bounding box
   */
  getGridPointsInBounds(bounds: BoundingBox, useMinorGrid: boolean = false): Vector2[] {
    const gridSize = useMinorGrid ? this.getMinorGridSize() : this._size;
    const points: Vector2[] = [];

    const startX = Math.floor(bounds.x / gridSize) * gridSize;
    const startY = Math.floor(bounds.y / gridSize) * gridSize;

    for (let x = startX; x <= bounds.x + bounds.width; x += gridSize) {
      for (let y = startY; y <= bounds.y + bounds.height; y += gridSize) {
        points.push(new Vector2(x, y));
      }
    }

    return points;
  }

  /**
   * Check if a point is on a grid line
   */
  isPointOnGridLine(
    point: Vector2,
    tolerance: number = 1,
    useMinorGrid: boolean = false
  ): boolean {
    const gridSize = useMinorGrid ? this.getMinorGridSize() : this._size;

    const xRemainder = Math.abs(point.x % gridSize);
    const yRemainder = Math.abs(point.y % gridSize);

    return (
      xRemainder < tolerance ||
      xRemainder > gridSize - tolerance ||
      yRemainder < tolerance ||
      yRemainder > gridSize - tolerance
    );
  }

  /**
   * Serialize grid settings to JSON
   */
  toJSON(): GridOptions {
    return {
      size: this._size,
      subDivisions: this._subDivisions,
      visible: this._visible,
      snapEnabled: this._snapEnabled,
      snapTolerance: this._snapTolerance,
      majorLineColor: this.majorLineColor,
      minorLineColor: this.minorLineColor,
      majorLineWidth: this.majorLineWidth,
      minorLineWidth: this.minorLineWidth,
    };
  }

  /**
   * Restore grid settings from JSON
   */
  fromJSON(data: GridOptions): void {
    this.applyOptions(data);
  }
}
