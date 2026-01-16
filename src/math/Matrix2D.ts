import { Vector2 } from './Vector2';

/**
 * 2D Transformation Matrix (3x3 matrix for 2D affine transformations)
 * Stored as [a, b, c, d, e, f] representing:
 * | a  c  e |
 * | b  d  f |
 * | 0  0  1 |
 */
export class Matrix2D {
  a: number;  // scale x
  b: number;  // skew y
  c: number;  // skew x
  d: number;  // scale y
  e: number;  // translate x
  f: number;  // translate y

  constructor(a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) {
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
    this.e = e;
    this.f = f;
  }

  /**
   * Create an identity matrix
   */
  static identity(): Matrix2D {
    return new Matrix2D(1, 0, 0, 1, 0, 0);
  }

  /**
   * Create a translation matrix
   */
  static translation(x: number, y: number): Matrix2D {
    return new Matrix2D(1, 0, 0, 1, x, y);
  }

  /**
   * Create a translation matrix from a vector
   */
  static translationVec(vec: Vector2): Matrix2D {
    return new Matrix2D(1, 0, 0, 1, vec.x, vec.y);
  }

  /**
   * Create a rotation matrix (angle in radians)
   */
  static rotation(angle: number): Matrix2D {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Matrix2D(cos, sin, -sin, cos, 0, 0);
  }

  /**
   * Create a scale matrix
   */
  static scale(sx: number, sy: number = sx): Matrix2D {
    return new Matrix2D(sx, 0, 0, sy, 0, 0);
  }

  /**
   * Create a scale matrix from a vector
   */
  static scaleVec(vec: Vector2): Matrix2D {
    return new Matrix2D(vec.x, 0, 0, vec.y, 0, 0);
  }

  /**
   * Multiply this matrix by another matrix
   */
  multiply(other: Matrix2D): Matrix2D {
    return new Matrix2D(
      this.a * other.a + this.c * other.b,
      this.b * other.a + this.d * other.b,
      this.a * other.c + this.c * other.d,
      this.b * other.c + this.d * other.d,
      this.a * other.e + this.c * other.f + this.e,
      this.b * other.e + this.d * other.f + this.f
    );
  }

  /**
   * Apply this transformation to a point
   */
  transformPoint(point: Vector2): Vector2 {
    return new Vector2(
      this.a * point.x + this.c * point.y + this.e,
      this.b * point.x + this.d * point.y + this.f
    );
  }

  /**
   * Apply this transformation to a vector (ignores translation)
   */
  transformVector(vec: Vector2): Vector2 {
    return new Vector2(
      this.a * vec.x + this.c * vec.y,
      this.b * vec.x + this.d * vec.y
    );
  }

  /**
   * Translate this matrix
   */
  translate(x: number, y: number): Matrix2D {
    return this.multiply(Matrix2D.translation(x, y));
  }

  /**
   * Rotate this matrix
   */
  rotate(angle: number): Matrix2D {
    return this.multiply(Matrix2D.rotation(angle));
  }

  /**
   * Scale this matrix
   */
  scale(sx: number, sy: number = sx): Matrix2D {
    return this.multiply(Matrix2D.scale(sx, sy));
  }

  /**
   * Calculate the determinant of this matrix
   */
  determinant(): number {
    return this.a * this.d - this.b * this.c;
  }

  /**
   * Get the inverse of this matrix
   */
  inverse(): Matrix2D | null {
    const det = this.determinant();

    if (Math.abs(det) < 0.000001) {
      console.warn('Matrix is not invertible (determinant near zero)');
      return null;
    }

    const invDet = 1 / det;

    return new Matrix2D(
      this.d * invDet,
      -this.b * invDet,
      -this.c * invDet,
      this.a * invDet,
      (this.c * this.f - this.d * this.e) * invDet,
      (this.b * this.e - this.a * this.f) * invDet
    );
  }

  /**
   * Extract the translation component
   */
  getTranslation(): Vector2 {
    return new Vector2(this.e, this.f);
  }

  /**
   * Extract the scale component
   */
  getScale(): Vector2 {
    const sx = Math.sqrt(this.a * this.a + this.b * this.b);
    const sy = Math.sqrt(this.c * this.c + this.d * this.d);
    return new Vector2(sx, sy);
  }

  /**
   * Extract the rotation angle in radians
   */
  getRotation(): number {
    return Math.atan2(this.b, this.a);
  }

  /**
   * Decompose the matrix into translation, rotation, and scale
   */
  decompose(): { translation: Vector2; rotation: number; scale: Vector2 } {
    return {
      translation: this.getTranslation(),
      rotation: this.getRotation(),
      scale: this.getScale(),
    };
  }

  /**
   * Create a transformation matrix from translation, rotation, and scale
   */
  static fromTRS(translation: Vector2, rotation: number, scale: Vector2): Matrix2D {
    return Matrix2D.identity()
      .translate(translation.x, translation.y)
      .rotate(rotation)
      .scale(scale.x, scale.y);
  }

  /**
   * Clone this matrix
   */
  clone(): Matrix2D {
    return new Matrix2D(this.a, this.b, this.c, this.d, this.e, this.f);
  }

  /**
   * Check if this matrix equals another matrix
   */
  equals(other: Matrix2D, epsilon: number = 0.0001): boolean {
    return (
      Math.abs(this.a - other.a) < epsilon &&
      Math.abs(this.b - other.b) < epsilon &&
      Math.abs(this.c - other.c) < epsilon &&
      Math.abs(this.d - other.d) < epsilon &&
      Math.abs(this.e - other.e) < epsilon &&
      Math.abs(this.f - other.f) < epsilon
    );
  }

  /**
   * Convert to array format [a, b, c, d, e, f]
   */
  toArray(): number[] {
    return [this.a, this.b, this.c, this.d, this.e, this.f];
  }

  /**
   * Convert to DOMMatrix for canvas operations
   */
  toDOMMatrix(): DOMMatrix {
    return new DOMMatrix([this.a, this.b, this.c, this.d, this.e, this.f]);
  }

  /**
   * Create from DOMMatrix
   */
  static fromDOMMatrix(matrix: DOMMatrix): Matrix2D {
    return new Matrix2D(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
  }

  /**
   * Convert to string representation
   */
  toString(): string {
    return `Matrix2D(${this.a.toFixed(2)}, ${this.b.toFixed(2)}, ${this.c.toFixed(2)}, ${this.d.toFixed(2)}, ${this.e.toFixed(2)}, ${this.f.toFixed(2)})`;
  }
}
