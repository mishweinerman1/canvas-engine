# Canvas Engine - Figma-like Graphic Design Editor

A high-performance canvas-based graphic design editor built with TypeScript, featuring seamless zoom/pan, layer management, grid snapping, image editing, and text tools.

## Features

- **High-Performance Rendering**: HTML5 Canvas with optimized render pipeline
- **Seamless Zoom & Pan**: Smooth viewport navigation with zoom range from 0.01x to 100x
- **Layer Management**: Hierarchical layers with visibility, locking, and reordering
- **Grid System**: Visual grid with snap-to-grid functionality
- **Image Editing**: Crop, resize, rotate, and apply filters to images
- **Text Editing**: Rich text with typography controls and inline editing
- **Extensible Architecture**: Event-driven system designed for future real-time collaboration

## Tech Stack

- **Language**: TypeScript (strict mode)
- **Build Tool**: Vite
- **Rendering**: HTML5 Canvas 2D API
- **Math**: Custom vector/matrix utilities

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build

```bash
npm run build
```

### Type Check

```bash
npm run type-check
```

## Architecture

### Core Components

- **Viewport**: Handles zoom, pan, and coordinate transformations
- **Layer System**: Base layer class with specialized types (Image, Text, Shape)
- **Renderer**: Optimized canvas rendering pipeline with viewport culling
- **LayerManager**: Layer ordering, selection, and operations
- **GridSystem**: Visual grid rendering and snap-to-grid logic
- **EventSystem**: State change notifications (designed for WebSocket integration)

### File Structure

```
canvas-engine/
├── src/
│   ├── core/          # Core engine components
│   ├── layers/        # Layer system
│   ├── tools/         # Interactive tools
│   ├── grid/          # Grid system
│   ├── math/          # Math utilities
│   ├── utils/         # Helper utilities
│   └── ui/            # UI components
└── types/             # TypeScript definitions
```

## Performance Targets

- **60 FPS** rendering at 1920x1080
- **<16ms** per frame
- **Smooth zoom** with no jank from 0.1x to 10x
- **<100ms** layer selection response
- Support **1000+ layers** without degradation

## Demo

The project includes an interactive demo that showcases the core features. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000) to try it.

### Demo Controls

**Mouse:**
- **Mouse Wheel**: Zoom in/out
- **Left Click**: Select layers
- **Shift + Click**: Add to selection
- **Space + Drag**: Pan the canvas
- **Middle Mouse + Drag**: Pan the canvas

**Keyboard:**
- **G**: Toggle grid visibility
- **R**: Reset viewport to default
- **F**: Fit all layers in view
- **0**: Reset zoom to 100%
- **Delete/Backspace**: Delete selected layers

## Keyboard Shortcuts (Planned)

Additional shortcuts to be implemented:
- `Ctrl/Cmd + A`: Select all layers
- `Ctrl/Cmd + D`: Duplicate selected layers
- `Arrow keys`: Nudge selected layers

## Development Roadmap

- [x] Project setup
- [x] Math utilities (Vector2, Matrix2D, Geometry)
- [x] Viewport system with zoom/pan
- [x] Base layer system
- [x] Canvas renderer with viewport culling
- [x] Grid system with snap-to-grid
- [x] Image layer with editing
- [x] Text layer with typography
- [x] Event system for state changes
- [x] Layer manager with selection
- [x] Interactive demo with controls
- [ ] Tool system (SelectTool, PanTool, ZoomTool)
- [ ] UI components (LayerPanel, Toolbar, PropertiesPanel)
- [ ] Shape layers (rectangles, circles, paths)
- [ ] Advanced performance optimizations

## Future Enhancements

- Real-time collaboration with WebSocket
- Advanced vector path editing
- Additional image filters and effects
- Component system for reusable elements
- Auto-layout capabilities
- Multi-format export (PNG, SVG, PDF)

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
