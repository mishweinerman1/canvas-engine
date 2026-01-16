import { CanvasEngine } from './core/CanvasEngine';
import { TextLayer } from './layers/TextLayer';
import { ShapeLayer, ShapeType } from './layers/ShapeLayer';
import { ImageLayer } from './layers/ImageLayer';
import { Vector2 } from './math/Vector2';

// Export all public APIs
export * from './core/CanvasEngine';
export * from './core/Viewport';
export * from './core/Renderer';
export * from './core/EventSystem';
export * from './layers/Layer';
export * from './layers/LayerManager';
export * from './layers/ImageLayer';
export * from './layers/TextLayer';
export * from './layers/ShapeLayer';
export * from './grid/GridSystem';
export * from './math/Vector2';
export * from './math/Matrix2D';
export * from './math/Geometry';

/**
 * Initialize the canvas engine demo
 */
function initDemo() {
  // Get canvas element
  const canvas = document.getElementById('main-canvas') as HTMLCanvasElement;
  if (!canvas) {
    console.error('Canvas element not found');
    return;
  }

  // Create engine instance
  const engine = new CanvasEngine(canvas, {
    rendererOptions: {
      backgroundColor: '#1e1e1e',
      enableAntialiasing: true,
    },
    gridOptions: {
      size: 32,
      visible: true,
      snapEnabled: true,
    },
  });

  // Create shapes
  // Rectangle with rounded corners
  const rectangle = new ShapeLayer(ShapeType.RECTANGLE, 150, 100);
  rectangle.position = new Vector2(600, 100);
  rectangle.fillColor = '#e74c3c';
  rectangle.strokeColor = '#c0392b';
  rectangle.strokeWidth = 3;
  rectangle.cornerRadius = 10;
  rectangle.name = 'Rounded Rectangle';
  engine.addLayer(rectangle);

  // Circle
  const circle = new ShapeLayer(ShapeType.CIRCLE, 120, 120);
  circle.position = new Vector2(800, 100);
  circle.fillColor = '#3498db';
  circle.strokeColor = '#2980b9';
  circle.strokeWidth = 3;
  circle.name = 'Circle';
  engine.addLayer(circle);

  // Hexagon
  const hexagon = new ShapeLayer(ShapeType.POLYGON, 100, 100);
  hexagon.position = new Vector2(600, 250);
  hexagon.fillColor = '#2ecc71';
  hexagon.strokeColor = '#27ae60';
  hexagon.strokeWidth = 3;
  hexagon.sides = 6;
  hexagon.name = 'Hexagon';
  engine.addLayer(hexagon);

  // Pentagon
  const pentagon = new ShapeLayer(ShapeType.POLYGON, 100, 100);
  pentagon.position = new Vector2(730, 250);
  pentagon.fillColor = '#f39c12';
  pentagon.strokeColor = '#e67e22';
  pentagon.strokeWidth = 3;
  pentagon.sides = 5;
  pentagon.name = 'Pentagon';
  engine.addLayer(pentagon);

  // Star (octagon)
  const star = new ShapeLayer(ShapeType.POLYGON, 100, 100);
  star.position = new Vector2(860, 250);
  star.fillColor = '#9b59b6';
  star.strokeColor = '#8e44ad';
  star.strokeWidth = 3;
  star.sides = 8;
  star.name = 'Octagon';
  engine.addLayer(star);

  // Ellipse
  const ellipse = new ShapeLayer(ShapeType.ELLIPSE, 180, 80);
  ellipse.position = new Vector2(600, 380);
  ellipse.fillColor = '#1abc9c';
  ellipse.strokeColor = '#16a085';
  ellipse.strokeWidth = 3;
  ellipse.name = 'Ellipse';
  engine.addLayer(ellipse);

  // Square (no fill, just stroke)
  const square = new ShapeLayer(ShapeType.RECTANGLE, 100, 100);
  square.position = new Vector2(820, 380);
  square.fillColor = null;
  square.strokeColor = '#ecf0f1';
  square.strokeWidth = 4;
  square.name = 'Square Outline';
  engine.addLayer(square);

  // Create a sample image layer (placeholder using data URL)
  const imageLayer = new ImageLayer(undefined, 'Sample Image');
  imageLayer.position = new Vector2(600, 520);

  // Create a simple gradient image as a placeholder
  const createPlaceholderImage = (): Promise<string> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      canvas.width = 200;
      canvas.height = 150;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        // Create gradient
        const gradient = ctx.createLinearGradient(0, 0, 200, 150);
        gradient.addColorStop(0, '#FF6B6B');
        gradient.addColorStop(0.5, '#4ECDC4');
        gradient.addColorStop(1, '#45B7D1');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 200, 150);

        // Add some text
        ctx.fillStyle = 'white';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Image Layer', 100, 75);
      }

      resolve(canvas.toDataURL());
    });
  };

  createPlaceholderImage().then((dataUrl) => {
    imageLayer.loadImage(dataUrl).then(() => {
      console.log('Image loaded successfully');
    }).catch(console.error);
  });

  engine.addLayer(imageLayer);

  // Create a welcome text layer
  const welcomeText = new TextLayer(undefined, 'Welcome', 'Welcome to Canvas Engine!');
  welcomeText.position = new Vector2(100, 100);
  welcomeText.fontSize = 48;
  welcomeText.fontWeight = 'bold';
  welcomeText.color = '#ffffff';
  engine.addLayer(welcomeText);

  // Create instruction text
  const instructionText = new TextLayer(
    undefined,
    'Instructions',
    'Mouse wheel: Zoom • Space + drag: Pan\nClick to select • Shift+click: Multi-select\nG: Toggle grid • F: Fit to view • R: Reset'
  );
  instructionText.position = new Vector2(100, 180);
  instructionText.fontSize = 16;
  instructionText.color = '#aaaaaa';
  instructionText.lineHeight = 1.8;
  engine.addLayer(instructionText);

  // Add a text label for shapes
  const shapesLabel = new TextLayer(undefined, 'Shapes Label', 'Shapes & Images →');
  shapesLabel.position = new Vector2(100, 320);
  shapesLabel.fontSize = 24;
  shapesLabel.color = '#95a5a6';
  engine.addLayer(shapesLabel);

  // Setup keyboard shortcuts
  const viewport = engine.getViewport();
  const grid = engine.getGridSystem();
  const layerManager = engine.getLayerManager();

  let isPanning = false;
  let lastMousePos: Vector2 | null = null;
  let isSpacePressed = false;

  // Keyboard events
  window.addEventListener('keydown', (e) => {
    switch (e.key.toLowerCase()) {
      case 'g':
        // Toggle grid
        grid.toggleVisibility();
        break;

      case ' ':
        // Space for panning
        e.preventDefault();
        isSpacePressed = true;
        canvas.style.cursor = 'grab';
        break;

      case 'r':
        // Reset viewport
        engine.resetViewport();
        break;

      case 'f':
        // Fit to view
        engine.fitToView();
        break;

      case '0':
        // Reset zoom to 100%
        viewport.setZoom(1);
        break;

      case 'delete':
      case 'backspace':
        // Delete selected layers
        layerManager.deleteSelectedLayers();
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') {
      isSpacePressed = false;
      isPanning = false;
      canvas.style.cursor = 'default';
    }
  });

  // Mouse events
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const mousePos = new Vector2(e.clientX - rect.left, e.clientY - rect.top);

    // Zoom with mouse wheel
    const delta = -e.deltaY;
    viewport.zoomBy(delta, mousePos);
  });

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const screenPos = new Vector2(e.clientX - rect.left, e.clientY - rect.top);

    if (isSpacePressed || e.button === 1) {
      // Pan mode
      isPanning = true;
      lastMousePos = screenPos;
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
    } else if (e.button === 0) {
      // Select layer
      const worldPos = engine.screenToWorld(screenPos);
      const layer = engine.getLayerAtPoint(worldPos);

      if (layer) {
        if (e.shiftKey) {
          // Add to selection
          layerManager.toggleLayerSelection(layer.id);
        } else {
          // Replace selection
          layerManager.selectLayer(layer.id);
        }
      } else {
        // Clear selection if clicking empty space
        layerManager.clearSelection();
      }
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    if (isPanning && lastMousePos) {
      const rect = canvas.getBoundingClientRect();
      const currentPos = new Vector2(e.clientX - rect.left, e.clientY - rect.top);
      const delta = currentPos.subtract(lastMousePos);

      viewport.panBy(delta);
      lastMousePos = currentPos;
    }
  });

  canvas.addEventListener('mouseup', () => {
    if (isPanning) {
      isPanning = false;
      canvas.style.cursor = isSpacePressed ? 'grab' : 'default';
    }
    lastMousePos = null;
  });

  canvas.addEventListener('mouseleave', () => {
    isPanning = false;
    lastMousePos = null;
  });

  // Start render loop
  engine.startRenderLoop();

  // Show performance metrics
  setInterval(() => {
    const metrics = engine.getPerformanceMetrics();
    console.log(`FPS: ${metrics.fps}, Frame Time: ${metrics.frameTime.toFixed(2)}ms`);
  }, 2000);

  // Make engine available globally for debugging
  (window as any).canvasEngine = engine;

  console.log('Canvas Engine initialized!');
  console.log('Try these shortcuts:');
  console.log('  G - Toggle grid');
  console.log('  R - Reset viewport');
  console.log('  F - Fit to view');
  console.log('  0 - Reset zoom to 100%');
  console.log('  Space + Drag - Pan');
  console.log('  Mouse Wheel - Zoom');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDemo);
} else {
  initDemo();
}
