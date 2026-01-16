import { CanvasEngine } from './core/CanvasEngine';
import { TextLayer } from './layers/TextLayer';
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
    'Try these interactions:\n• Mouse wheel to zoom\n• Space + drag to pan\n• Click to select layers\n• G to toggle grid'
  );
  instructionText.position = new Vector2(100, 200);
  instructionText.fontSize = 18;
  instructionText.color = '#aaaaaa';
  instructionText.lineHeight = 1.6;
  engine.addLayer(instructionText);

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
