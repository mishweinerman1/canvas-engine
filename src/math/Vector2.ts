/**
 * 2D Vector class for position, direction, and math operations
 */
export class Vector2 {
  x: number;
  y: number;

  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }

  /**
   * Create a Vector2 from another vector-like object
   */
  static from(point: { x: number; y: number }): Vector2 {
    return new Vector2(point.x, point.y);
  }

  /**
   * Create a zero vector
   */
  static zero(): Vector2 {
    return new Vector2(0, 0);
  }

  /**
   * Create a unit vector (1, 1)
   */
  static one(): Vector2 {
    return new Vector2(1, 1);
  }

  /**
   * Add another vector to this vector
   */
  add(other: Vector2): Vector2 {
    return new Vector2(this.x + other.x, this.y + other.y);
  }

  /**
   * Subtract another vector from this vector
   */
  subtract(other: Vector2): Vector2 {
    return new Vector2(this.x - other.x, this.y - other.y);
  }

  /**
   * Multiply this vector by a scalar
   */
  multiply(scalar: number): Vector2 {
    return new Vector2(this.x * scalar, this.y * scalar);
  }

  /**
   * Divide this vector by a scalar
   */
  divide(scalar: number): Vector2 {
    if (scalar === 0) {
      console.warn('Division by zero in Vector2.divide');
      return Vector2.zero();
    }
    return new Vector2(this.x / scalar, this.y / scalar);
  }

  /**
   * Calculate the dot product with another vector
   */
  dot(other: Vector2): number {
    return this.x * other.x + this.y * other.y;
  }

  /**
   * Calculate the cross product (z-component) with another vector
   */
  cross(other: Vector2): number {
    return this.x * other.y - this.y * other.x;
  }

  /**
   * Get the length (magnitude) of this vector
   */
  length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  /**
   * Get the squared length (more efficient when comparing lengths)
   */
  lengthSquared(): number {
    return this.x * this.x + this.y * this.y;
  }

  /**
   * Get the distance to another vector
   */
  distance(other: Vector2): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Get the squared distance to another vector
   */
  distanceSquared(other: Vector2): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return dx * dx + dy * dy;
  }

  /**
   * Normalize this vector (make it unit length)
   */
  normalize(): Vector2 {
    const len = this.length();
    if (len === 0) {
      return Vector2.zero();
    }
    return this.divide(len);
  }

  /**
   * Rotate this vector by an angle (in radians)
   */
  rotate(angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Vector2(
      this.x * cos - this.y * sin,
      this.x * sin + this.y * cos
    );
  }

  /**
   * Get the angle of this vector in radians
   */
  angle(): number {
    return Math.atan2(this.y, this.x);
  }

  /**
   * Get the angle between this vector and another in radians
   */
  angleTo(other: Vector2): number {
    return Math.atan2(other.y - this.y, other.x - this.x);
  }

  /**
   * Linearly interpolate between this vector and another
   */
  lerp(other: Vector2, t: number): Vector2 {
    return new Vector2(
      this.x + (other.x - this.x) * t,
      this.y + (other.y - this.y) * t
    );
  }

  /**
   * Clamp this vector between min and max vectors
   */
  clamp(min: Vector2, max: Vector2): Vector2 {
    return new Vector2(
      Math.max(min.x, Math.min(max.x, this.x)),
      Math.max(min.y, Math.min(max.y, this.y))
    );
  }

  /**
   * Round the vector components to integers
   */
  round(): Vector2 {
    return new Vector2(Math.round(this.x), Math.round(this.y));
  }

  /**
   * Floor the vector components
   */
  floor(): Vector2 {
    return new Vector2(Math.floor(this.x), Math.floor(this.y));
  }

  /**
   * Ceil the vector components
   */
  ceil(): Vector2 {
    return new Vector2(Math.ceil(this.x), Math.ceil(this.y));
  }

  /**
   * Create a copy of this vector
   */
  clone(): Vector2 {
    return new Vector2(this.x, this.y);
  }

  /**
   * Check if this vector equals another vector
   */
  equals(other: Vector2, epsilon: number = 0.0001): boolean {
    return (
      Math.abs(this.x - other.x) < epsilon &&
      Math.abs(this.y - other.y) < epsilon
    );
  }

  /**
   * Convert to a plain object
   */
  toObject(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  /**
   * Convert to a string representation
   */
  toString(): string {
    return `Vector2(${this.x.toFixed(2)}, ${this.y.toFixed(2)})`;
  }
}
