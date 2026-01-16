import { Layer, LayerType, LayerProperties } from './Layer';
import { Vector2 } from '../math/Vector2';
import { BoundingBox } from '../math/Geometry';
import { Viewport } from '../core/Viewport';

/**
 * Text alignment options
 */
export type TextAlign = 'left' | 'center' | 'right';

/**
 * Text baseline options
 */
export type TextBaseline = 'top' | 'middle' | 'bottom' | 'alphabetic';

/**
 * Font weight options
 */
export type FontWeight = 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';

/**
 * Font style options
 */
export type FontStyle = 'normal' | 'italic' | 'oblique';

/**
 * Text layer properties for serialization
 */
export interface TextLayerProperties extends LayerProperties {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: FontWeight;
  fontStyle: FontStyle;
  color: string;
  align: TextAlign;
  baseline: TextBaseline;
  lineHeight: number;
  letterSpacing: number;
  maxWidth: number | null;
  strokeColor: string | null;
  strokeWidth: number;
}

/**
 * Text layer with typography controls
 */
export class TextLayer extends Layer {
  readonly type = LayerType.TEXT;

  // Text content
  private _content: string = 'Text';

  // Typography
  fontFamily: string = 'Arial, sans-serif';
  fontSize: number = 24;
  fontWeight: FontWeight = 'normal';
  fontStyle: FontStyle = 'normal';
  color: string = '#000000';

  // Layout
  align: TextAlign = 'left';
  baseline: TextBaseline = 'top';
  lineHeight: number = 1.2;
  letterSpacing: number = 0;
  maxWidth: number | null = null; // For text wrapping

  // Stroke
  strokeColor: string | null = null;
  strokeWidth: number = 0;

  // Editing state
  private _isEditing: boolean = false;

  // Cached measurements
  private _cachedMetrics: TextMetrics | null = null;
  private _cachedLines: string[] | null = null;

  constructor(id?: string, name?: string, content?: string) {
    super(id, name || 'Text');
    if (content) {
      this._content = content;
    }
  }

  /**
   * Get/set text content
   */
  get content(): string {
    return this._content;
  }

  set content(value: string) {
    this._content = value;
    this._cachedMetrics = null;
    this._cachedLines = null;
    this._invalidateTransform();
  }

  /**
   * Get editing state
   */
  get isEditing(): boolean {
    return this._isEditing;
  }

  /**
   * Start editing the text
   */
  startEditing(): void {
    this._isEditing = true;
  }

  /**
   * Stop editing the text
   */
  stopEditing(): void {
    this._isEditing = false;
  }

  /**
   * Update text content during editing
   */
  updateText(newText: string): void {
    this.content = newText;
  }

  /**
   * Build font string for canvas
   */
  private _buildFontString(): string {
    return `${this.fontStyle} ${this.fontWeight} ${this.fontSize}px ${this.fontFamily}`;
  }

  /**
   * Measure text and cache the result
   */
  measureText(ctx?: CanvasRenderingContext2D): TextMetrics {
    if (this._cachedMetrics) {
      return this._cachedMetrics;
    }

    // Create temporary context if not provided
    const tempCtx = ctx || document.createElement('canvas').getContext('2d');
    if (!tempCtx) {
      throw new Error('Failed to create canvas context');
    }

    tempCtx.font = this._buildFontString();
    tempCtx.letterSpacing = `${this.letterSpacing}px`;

    this._cachedMetrics = tempCtx.measureText(this._content);
    return this._cachedMetrics;
  }

  /**
   * Get wrapped lines of text
   */
  private _getWrappedLines(ctx: CanvasRenderingContext2D): string[] {
    if (this._cachedLines) {
      return this._cachedLines;
    }

    if (!this.maxWidth) {
      this._cachedLines = [this._content];
      return this._cachedLines;
    }

    const words = this._content.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);

      if (metrics.width > this.maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    this._cachedLines = lines.length > 0 ? lines : [this._content];
    return this._cachedLines;
  }

  /**
   * Get text dimensions
   */
  getTextDimensions(ctx?: CanvasRenderingContext2D): { width: number; height: number } {
    const tempCtx = ctx || document.createElement('canvas').getContext('2d');
    if (!tempCtx) {
      return { width: 0, height: 0 };
    }

    tempCtx.font = this._buildFontString();
    tempCtx.letterSpacing = `${this.letterSpacing}px`;

    const lines = this._getWrappedLines(tempCtx);
    let maxWidth = 0;

    for (const line of lines) {
      const metrics = tempCtx.measureText(line);
      maxWidth = Math.max(maxWidth, metrics.width);
    }

    const lineHeightPx = this.fontSize * this.lineHeight;
    const height = lines.length * lineHeightPx;

    return { width: maxWidth, height };
  }

  /**
   * Calculate bounds
   */
  protected calculateBounds(): BoundingBox {
    const { width, height } = this.getTextDimensions();

    // Adjust for alignment
    let x = 0;
    if (this.align === 'center') {
      x = -width / 2;
    } else if (this.align === 'right') {
      x = -width;
    }

    // Create corners
    const corners = [
      new Vector2(x, 0),
      new Vector2(x + width, 0),
      new Vector2(x + width, height),
      new Vector2(x, height),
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
    const { width, height } = this.getTextDimensions();

    let x = 0;
    if (this.align === 'center') {
      x = -width / 2;
    } else if (this.align === 'right') {
      x = -width;
    }

    return (
      localPoint.x >= x &&
      localPoint.x <= x + width &&
      localPoint.y >= 0 &&
      localPoint.y <= height
    );
  }

  /**
   * Render the text
   */
  protected renderContent(ctx: CanvasRenderingContext2D, _viewport: Viewport): void {
    // Set font properties
    ctx.font = this._buildFontString();
    ctx.fillStyle = this.color;
    ctx.textAlign = this.align;
    ctx.textBaseline = this.baseline;
    ctx.letterSpacing = `${this.letterSpacing}px`;

    const lines = this._getWrappedLines(ctx);
    const lineHeightPx = this.fontSize * this.lineHeight;

    // Draw each line
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const y = i * lineHeightPx + (this.baseline === 'top' ? 0 : this.fontSize);

      let x = 0;
      if (this.align === 'center') {
        const metrics = ctx.measureText(line);
        x = -metrics.width / 2;
      } else if (this.align === 'right') {
        const metrics = ctx.measureText(line);
        x = -metrics.width;
      }

      // Draw stroke if enabled
      if (this.strokeColor && this.strokeWidth > 0) {
        ctx.strokeStyle = this.strokeColor;
        ctx.lineWidth = this.strokeWidth;
        ctx.strokeText(line, x, y);
      }

      // Draw fill
      ctx.fillText(line, x, y);
    }

    // Draw editing cursor if editing
    if (this._isEditing) {
      this._drawEditingCursor(ctx);
    }
  }

  /**
   * Draw the editing cursor
   */
  private _drawEditingCursor(ctx: CanvasRenderingContext2D): void {
    const { width } = this.getTextDimensions();

    let x = width;
    if (this.align === 'center') {
      x = width / 2;
    } else if (this.align === 'right') {
      x = 0;
    }

    // Animate cursor blink
    const blinkRate = 530; // ms
    const visible = Math.floor(Date.now() / blinkRate) % 2 === 0;

    if (visible) {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.fontSize);
      ctx.stroke();
    }
  }

  /**
   * Set font properties
   */
  setFont(fontFamily: string, fontSize: number, fontWeight?: FontWeight, fontStyle?: FontStyle): void {
    this.fontFamily = fontFamily;
    this.fontSize = fontSize;
    if (fontWeight) this.fontWeight = fontWeight;
    if (fontStyle) this.fontStyle = fontStyle;

    this._cachedMetrics = null;
    this._cachedLines = null;
    this._invalidateTransform();
  }

  /**
   * Clone the layer
   */
  clone(): TextLayer {
    const cloned = new TextLayer(undefined, `${this.name} Copy`, this._content);

    // Copy base properties
    cloned.fromJSON(this.toJSON());

    return cloned;
  }

  /**
   * Serialize to JSON
   */
  toJSON(): TextLayerProperties {
    return {
      ...super.toJSON(),
      content: this._content,
      fontFamily: this.fontFamily,
      fontSize: this.fontSize,
      fontWeight: this.fontWeight,
      fontStyle: this.fontStyle,
      color: this.color,
      align: this.align,
      baseline: this.baseline,
      lineHeight: this.lineHeight,
      letterSpacing: this.letterSpacing,
      maxWidth: this.maxWidth,
      strokeColor: this.strokeColor,
      strokeWidth: this.strokeWidth,
    };
  }

  /**
   * Restore from JSON
   */
  override fromJSON(data: Partial<TextLayerProperties>): void {
    super.fromJSON(data);

    if (data.content !== undefined) this._content = data.content;
    if (data.fontFamily !== undefined) this.fontFamily = data.fontFamily;
    if (data.fontSize !== undefined) this.fontSize = data.fontSize;
    if (data.fontWeight !== undefined) this.fontWeight = data.fontWeight;
    if (data.fontStyle !== undefined) this.fontStyle = data.fontStyle;
    if (data.color !== undefined) this.color = data.color;
    if (data.align !== undefined) this.align = data.align;
    if (data.baseline !== undefined) this.baseline = data.baseline;
    if (data.lineHeight !== undefined) this.lineHeight = data.lineHeight;
    if (data.letterSpacing !== undefined) this.letterSpacing = data.letterSpacing;
    if (data.maxWidth !== undefined) this.maxWidth = data.maxWidth;
    if (data.strokeColor !== undefined) this.strokeColor = data.strokeColor;
    if (data.strokeWidth !== undefined) this.strokeWidth = data.strokeWidth;

    this._cachedMetrics = null;
    this._cachedLines = null;
  }
}
