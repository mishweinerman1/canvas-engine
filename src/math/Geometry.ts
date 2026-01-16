import { Vector2 } from './Vector2';

/**
 * Bounding box (axis-aligned rectangle)
 */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Rectangle defined by min and max points
 */
export interface Rect {
  min: Vector2;
  max: Vector2;
}

/**
 * Geometry utility functions for intersections, bounds, and spatial calculations
 */
export class Geometry {
  /**
   * Create a bounding box from x, y, width, height
   */
  static createBoundingBox(x: number, y: number, width: number, height: number): BoundingBox {
    return { x, y, width, height };
  }

  /**
   * Create a bounding box from two points
   */
  static boundingBoxFromPoints(p1: Vector2, p2: Vector2): BoundingBox {
    const minX = Math.min(p1.x, p2.x);
    const minY = Math.min(p1.y, p2.y);
    const maxX = Math.max(p1.x, p2.x);
    const maxY = Math.max(p1.y, p2.y);

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  /**
   * Create a bounding box that encompasses multiple bounding boxes
   */
  static unionBoundingBoxes(boxes: BoundingBox[]): BoundingBox | null {
    if (boxes.length === 0) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const box of boxes) {
      minX = Math.min(minX, box.x);
      minY = Math.min(minY, box.y);
      maxX = Math.max(maxX, box.x + box.width);
      maxY = Math.max(maxY, box.y + box.height);
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  /**
   * Get the center point of a bounding box
   */
  static getBoundingBoxCenter(box: BoundingBox): Vector2 {
    return new Vector2(box.x + box.width / 2, box.y + box.height / 2);
  }

  /**
   * Get the corners of a bounding box
   */
  static getBoundingBoxCorners(box: BoundingBox): Vector2[] {
    return [
      new Vector2(box.x, box.y),                          // top-left
      new Vector2(box.x + box.width, box.y),              // top-right
      new Vector2(box.x + box.width, box.y + box.height), // bottom-right
      new Vector2(box.x, box.y + box.height),             // bottom-left
    ];
  }

  /**
   * Check if a point is inside a bounding box
   */
  static pointInBoundingBox(point: Vector2, box: BoundingBox): boolean {
    return (
      point.x >= box.x &&
      point.x <= box.x + box.width &&
      point.y >= box.y &&
      point.y <= box.y + box.height
    );
  }

  /**
   * Check if two bounding boxes intersect
   */
  static boundingBoxesIntersect(box1: BoundingBox, box2: BoundingBox): boolean {
    return (
      box1.x < box2.x + box2.width &&
      box1.x + box1.width > box2.x &&
      box1.y < box2.y + box2.height &&
      box1.y + box1.height > box2.y
    );
  }

  /**
   * Check if one bounding box completely contains another
   */
  static boundingBoxContains(outer: BoundingBox, inner: BoundingBox): boolean {
    return (
      inner.x >= outer.x &&
      inner.y >= outer.y &&
      inner.x + inner.width <= outer.x + outer.width &&
      inner.y + inner.height <= outer.y + outer.height
    );
  }

  /**
   * Expand a bounding box by a given amount
   */
  static expandBoundingBox(box: BoundingBox, amount: number): BoundingBox {
    return {
      x: box.x - amount,
      y: box.y - amount,
      width: box.width + amount * 2,
      height: box.height + amount * 2,
    };
  }

  /**
   * Clamp a bounding box within another bounding box
   */
  static clampBoundingBox(box: BoundingBox, bounds: BoundingBox): BoundingBox {
    const x = Math.max(bounds.x, Math.min(box.x, bounds.x + bounds.width - box.width));
    const y = Math.max(bounds.y, Math.min(box.y, bounds.y + bounds.height - box.height));

    return {
      x,
      y,
      width: box.width,
      height: box.height,
    };
  }

  /**
   * Check if a point is inside a circle
   */
  static pointInCircle(point: Vector2, center: Vector2, radius: number): boolean {
    return point.distanceSquared(center) <= radius * radius;
  }

  /**
   * Check if two circles intersect
   */
  static circlesIntersect(center1: Vector2, radius1: number, center2: Vector2, radius2: number): boolean {
    const distanceSquared = center1.distanceSquared(center2);
    const radiiSum = radius1 + radius2;
    return distanceSquared <= radiiSum * radiiSum;
  }

  /**
   * Calculate the distance from a point to a line segment
   */
  static pointToLineSegmentDistance(point: Vector2, lineStart: Vector2, lineEnd: Vector2): number {
    const lineVec = lineEnd.subtract(lineStart);
    const pointVec = point.subtract(lineStart);

    const lineLengthSquared = lineVec.lengthSquared();

    if (lineLengthSquared === 0) {
      return point.distance(lineStart);
    }

    const t = Math.max(0, Math.min(1, pointVec.dot(lineVec) / lineLengthSquared));
    const projection = lineStart.add(lineVec.multiply(t));

    return point.distance(projection);
  }

  /**
   * Check if a point is near a line segment (within tolerance)
   */
  static pointNearLineSegment(
    point: Vector2,
    lineStart: Vector2,
    lineEnd: Vector2,
    tolerance: number
  ): boolean {
    return this.pointToLineSegmentDistance(point, lineStart, lineEnd) <= tolerance;
  }

  /**
   * Calculate the intersection point of two line segments (if they intersect)
   */
  static lineSegmentIntersection(
    a1: Vector2,
    a2: Vector2,
    b1: Vector2,
    b2: Vector2
  ): Vector2 | null {
    const d1 = a2.subtract(a1);
    const d2 = b2.subtract(b1);

    const cross = d1.cross(d2);

    if (Math.abs(cross) < 0.000001) {
      return null; // Lines are parallel
    }

    const t1 = b1.subtract(a1).cross(d2) / cross;
    const t2 = b1.subtract(a1).cross(d1) / cross;

    if (t1 >= 0 && t1 <= 1 && t2 >= 0 && t2 <= 1) {
      return a1.add(d1.multiply(t1));
    }

    return null;
  }

  /**
   * Clamp a value between min and max
   */
  static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Linear interpolation between two values
   */
  static lerp(start: number, end: number, t: number): number {
    return start + (end - start) * t;
  }

  /**
   * Smooth step interpolation (ease in/out)
   */
  static smoothStep(start: number, end: number, t: number): number {
    t = this.clamp((t - start) / (end - start), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * Convert degrees to radians
   */
  static degToRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Convert radians to degrees
   */
  static radToDeg(radians: number): number {
    return radians * (180 / Math.PI);
  }

  /**
   * Calculate the area of a bounding box
   */
  static boundingBoxArea(box: BoundingBox): number {
    return box.width * box.height;
  }

  /**
   * Check if a bounding box is valid (positive dimensions)
   */
  static isValidBoundingBox(box: BoundingBox): boolean {
    return box.width > 0 && box.height > 0;
  }

  /**
   * Snap a value to a grid
   */
  static snapToGrid(value: number, gridSize: number): number {
    return Math.round(value / gridSize) * gridSize;
  }

  /**
   * Snap a point to a grid
   */
  static snapPointToGrid(point: Vector2, gridSize: number): Vector2 {
    return new Vector2(
      this.snapToGrid(point.x, gridSize),
      this.snapToGrid(point.y, gridSize)
    );
  }

  /**
   * Calculate the angle between two points in radians
   */
  static angleBetweenPoints(from: Vector2, to: Vector2): number {
    return Math.atan2(to.y - from.y, to.x - from.x);
  }
}
