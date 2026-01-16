import { Layer, LayerType, LayerProperties } from './Layer';
import { Vector2 } from '../math/Vector2';
import { BoundingBox } from '../math/Geometry';
import { Viewport } from '../core/Viewport';

/**
 * Shape types
 */
export enum ShapeType {
  RECTANGLE = 'rectangle',
  CIRCLE = 'circle',
  ELLIPSE = 'ellipse',
  POLYGON = 'polygon',
  LINE = 'line',
}

/**
 * Shape layer properties for serialization
 */
export interface ShapeLayerProperties extends LayerProperties {
  shapeType: ShapeType;
  width: number;
  height: number;
  fillColor: string | null;
  strokeColor: string | null;
  strokeWidth: number;
  cornerRadius: number;
  sides: number; // for polygons
  points: { x: number; y: number }[]; // for custom polygons
}

/**
 * Shape layer for rendering vector shapes
 */
export class ShapeLayer extends Layer {
  readonly type = LayerType.SHAPE;

  // Shape properties
  shapeType: ShapeType = ShapeType.RECTANGLE;
  width: number = 100;
  height: number = 100;

  // Visual properties
  fillColor: string | null = '#4a90e2';
  strokeColor: string | null = null;
  strokeWidth: number = 2;
  cornerRadius: number = 0; // for rounded rectangles

  // Polygon properties
  sides: number = 6; // for regular polygons
  points: Vector2[] = []; // for custom polygons

  constructor(
    shapeType: ShapeType = ShapeType.RECTANGLE,
    width: number = 100,
    height: number = 100,
    id?: string,
    name?: string
  ) {
    super(id, name || `${shapeType} Shape`);
    this.shapeType = shapeType;
    this.width = width;
    this.height = height;
  }

  /**
   * Set shape dimensions
   */
  setSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this._invalidateTransform();
  }

  /**
   * Set fill color
   */
  setFillColor(color: string | null): void {
    this.fillColor = color;
  }

  /**
   * Set stroke color and width
   */
  setStroke(color: string | null, width: number = 2): void {
    this.strokeColor = color;
    this.strokeWidth = width;
  }

  /**
   * Set corner radius for rectangles
   */
  setCornerRadius(radius: number): void {
    this.cornerRadius = Math.max(0, radius);
  }

  /**
   * Set number of sides for polygon
   */
  setSides(sides: number): void {
    this.sides = Math.max(3, Math.floor(sides));
  }

  /**
   * Calculate bounds
   */
  protected calculateBounds(): BoundingBox {
    // For most shapes, use width and height
    const corners = [
      new Vector2(0, 0),
      new Vector2(this.width, 0),
      new Vector2(this.width, this.height),
      new Vector2(0, this.height),
    ];

    // Transform to world space
    const transform = this.getTransformMatrix();
    const transformedCorners = corners.map((c) => transform.transformPoint(c));

    // Find bounding box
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
    switch (this.shapeType) {
      case ShapeType.RECTANGLE:
        return this._hitTestRectangle(localPoint);

      case ShapeType.CIRCLE:
      case ShapeType.ELLIPSE:
        return this._hitTestEllipse(localPoint);

      case ShapeType.POLYGON:
        return this._hitTestPolygon(localPoint);

      case ShapeType.LINE:
        return this._hitTestLine(localPoint);

      default:
        return this._hitTestRectangle(localPoint);
    }
  }

  /**
   * Hit test for rectangle
   */
  private _hitTestRectangle(point: Vector2): boolean {
    return (
      point.x >= 0 &&
      point.x <= this.width &&
      point.y >= 0 &&
      point.y <= this.height
    );
  }

  /**
   * Hit test for ellipse
   */
  private _hitTestEllipse(point: Vector2): boolean {
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const radiusX = this.width / 2;
    const radiusY = this.height / 2;

    const dx = point.x - centerX;
    const dy = point.y - centerY;

    return (dx * dx) / (radiusX * radiusX) + (dy * dy) / (radiusY * radiusY) <= 1;
  }

  /**
   * Hit test for polygon (using ray casting)
   */
  private _hitTestPolygon(point: Vector2): boolean {
    const polygonPoints = this._getPolygonPoints();
    if (polygonPoints.length < 3) return false;

    let inside = false;
    for (let i = 0, j = polygonPoints.length - 1; i < polygonPoints.length; j = i++) {
      const xi = polygonPoints[i].x;
      const yi = polygonPoints[i].y;
      const xj = polygonPoints[j].x;
      const yj = polygonPoints[j].y;

      const intersect =
        yi > point.y !== yj > point.y &&
        point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

      if (intersect) inside = !inside;
    }

    return inside;
  }

  /**
   * Hit test for line
   */
  private _hitTestLine(point: Vector2): boolean {
    const tolerance = Math.max(5, this.strokeWidth);
    const start = new Vector2(0, this.height / 2);
    const end = new Vector2(this.width, this.height / 2);

    const lineVec = end.subtract(start);
    const pointVec = point.subtract(start);

    const lineLengthSquared = lineVec.lengthSquared();
    if (lineLengthSquared === 0) return point.distance(start) <= tolerance;

    const t = Math.max(0, Math.min(1, pointVec.dot(lineVec) / lineLengthSquared));
    const projection = start.add(lineVec.multiply(t));

    return point.distance(projection) <= tolerance;
  }

  /**
   * Get polygon points for regular polygon
   */
  private _getPolygonPoints(): Vector2[] {
    if (this.points.length > 0) {
      return this.points;
    }

    // Generate regular polygon
    const points: Vector2[] = [];
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const radius = Math.min(this.width, this.height) / 2;

    for (let i = 0; i < this.sides; i++) {
      const angle = (i * 2 * Math.PI) / this.sides - Math.PI / 2;
      points.push(
        new Vector2(
          centerX + radius * Math.cos(angle),
          centerY + radius * Math.sin(angle)
        )
      );
    }

    return points;
  }

  /**
   * Render the shape
   */
  protected renderContent(ctx: CanvasRenderingContext2D, _viewport: Viewport): void {
    ctx.beginPath();

    switch (this.shapeType) {
      case ShapeType.RECTANGLE:
        this._drawRectangle(ctx);
        break;

      case ShapeType.CIRCLE:
      case ShapeType.ELLIPSE:
        this._drawEllipse(ctx);
        break;

      case ShapeType.POLYGON:
        this._drawPolygon(ctx);
        break;

      case ShapeType.LINE:
        this._drawLine(ctx);
        break;
    }

    // Fill
    if (this.fillColor) {
      ctx.fillStyle = this.fillColor;
      ctx.fill();
    }

    // Stroke
    if (this.strokeColor && this.strokeWidth > 0) {
      ctx.strokeStyle = this.strokeColor;
      ctx.lineWidth = this.strokeWidth;
      ctx.stroke();
    }
  }

  /**
   * Draw rectangle
   */
  private _drawRectangle(ctx: CanvasRenderingContext2D): void {
    if (this.cornerRadius > 0) {
      const radius = Math.min(
        this.cornerRadius,
        this.width / 2,
        this.height / 2
      );

      ctx.moveTo(radius, 0);
      ctx.lineTo(this.width - radius, 0);
      ctx.arcTo(this.width, 0, this.width, radius, radius);
      ctx.lineTo(this.width, this.height - radius);
      ctx.arcTo(this.width, this.height, this.width - radius, this.height, radius);
      ctx.lineTo(radius, this.height);
      ctx.arcTo(0, this.height, 0, this.height - radius, radius);
      ctx.lineTo(0, radius);
      ctx.arcTo(0, 0, radius, 0, radius);
    } else {
      ctx.rect(0, 0, this.width, this.height);
    }
  }

  /**
   * Draw ellipse
   */
  private _drawEllipse(ctx: CanvasRenderingContext2D): void {
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const radiusX = this.width / 2;
    const radiusY = this.height / 2;

    ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
  }

  /**
   * Draw polygon
   */
  private _drawPolygon(ctx: CanvasRenderingContext2D): void {
    const points = this._getPolygonPoints();

    if (points.length < 3) return;

    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
  }

  /**
   * Draw line
   */
  private _drawLine(ctx: CanvasRenderingContext2D): void {
    ctx.moveTo(0, this.height / 2);
    ctx.lineTo(this.width, this.height / 2);
  }

  /**
   * Clone the layer
   */
  clone(): ShapeLayer {
    const cloned = new ShapeLayer(
      this.shapeType,
      this.width,
      this.height,
      undefined,
      `${this.name} Copy`
    );

    // Copy base properties
    cloned.fromJSON(this.toJSON());

    return cloned;
  }

  /**
   * Serialize to JSON
   */
  toJSON(): ShapeLayerProperties {
    return {
      ...super.toJSON(),
      shapeType: this.shapeType,
      width: this.width,
      height: this.height,
      fillColor: this.fillColor,
      strokeColor: this.strokeColor,
      strokeWidth: this.strokeWidth,
      cornerRadius: this.cornerRadius,
      sides: this.sides,
      points: this.points.map((p) => p.toObject()),
    };
  }

  /**
   * Restore from JSON
   */
  override fromJSON(data: Partial<ShapeLayerProperties>): void {
    super.fromJSON(data);

    if (data.shapeType !== undefined) this.shapeType = data.shapeType;
    if (data.width !== undefined) this.width = data.width;
    if (data.height !== undefined) this.height = data.height;
    if (data.fillColor !== undefined) this.fillColor = data.fillColor;
    if (data.strokeColor !== undefined) this.strokeColor = data.strokeColor;
    if (data.strokeWidth !== undefined) this.strokeWidth = data.strokeWidth;
    if (data.cornerRadius !== undefined) this.cornerRadius = data.cornerRadius;
    if (data.sides !== undefined) this.sides = data.sides;
    if (data.points !== undefined) {
      this.points = data.points.map((p) => Vector2.from(p));
    }
  }
}
