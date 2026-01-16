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

## Keyboard Shortcuts

- `Space + Drag`: Pan canvas
- `Ctrl/Cmd + Scroll`: Zoom in/out
- `Ctrl/Cmd + A`: Select all layers
- `Delete`: Remove selected layers
- `Ctrl/Cmd + D`: Duplicate selected layers
- `Arrow keys`: Nudge selected layers
- `G`: Toggle grid visibility

## Development Roadmap

- [x] Project setup
- [ ] Math utilities (Vector2, Matrix2D, Geometry)
- [ ] Viewport system with zoom/pan
- [ ] Base layer system
- [ ] Canvas renderer
- [ ] Grid system
- [ ] Image layer with editing
- [ ] Text layer with typography
- [ ] Tool system
- [ ] Event system
- [ ] UI components
- [ ] Performance optimizations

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
