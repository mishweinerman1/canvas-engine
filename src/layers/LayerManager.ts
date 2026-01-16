import { Layer } from './Layer';
import { Vector2 } from '../math/Vector2';
import { EventSystem, CanvasEvent, LayerEventData } from '../core/EventSystem';

/**
 * Layer manager handles layer collection, ordering, and selection
 */
export class LayerManager {
  private layers: Layer[] = [];
  private selectedLayerIds: Set<string> = new Set();
  private eventSystem: EventSystem;

  constructor(eventSystem: EventSystem) {
    this.eventSystem = eventSystem;
  }

  /**
   * Get all layers
   */
  getAllLayers(): Layer[] {
    return [...this.layers];
  }

  /**
   * Get layer count
   */
  getLayerCount(): number {
    return this.layers.length;
  }

  /**
   * Get a layer by ID
   */
  getLayerById(id: string): Layer | null {
    return this.layers.find((layer) => layer.id === id) || null;
  }

  /**
   * Get a layer by index
   */
  getLayerByIndex(index: number): Layer | null {
    if (index >= 0 && index < this.layers.length) {
      return this.layers[index];
    }
    return null;
  }

  /**
   * Get the index of a layer
   */
  getLayerIndex(layerId: string): number {
    return this.layers.findIndex((layer) => layer.id === layerId);
  }

  /**
   * Add a layer at the top of the stack
   */
  addLayer(layer: Layer): void {
    this.addLayerAt(layer, this.layers.length);
  }

  /**
   * Add a layer at a specific index
   */
  addLayerAt(layer: Layer, index: number): void {
    const clampedIndex = Math.max(0, Math.min(index, this.layers.length));
    this.layers.splice(clampedIndex, 0, layer);

    // Update z-indices
    this._updateZIndices();

    // Emit event
    this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_ADDED, {
      layerId: layer.id,
      layer,
      index: clampedIndex,
    });
  }

  /**
   * Remove a layer by ID
   */
  removeLayer(layerId: string): Layer | null {
    const index = this.getLayerIndex(layerId);
    if (index === -1) return null;

    const layer = this.layers[index];
    this.layers.splice(index, 1);

    // Deselect if selected
    this.deselectLayer(layerId);

    // Update z-indices
    this._updateZIndices();

    // Emit event
    this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_REMOVED, {
      layerId,
      layer,
      index,
    });

    // Dispose of layer resources
    layer.dispose();

    return layer;
  }

  /**
   * Remove all layers
   */
  removeAllLayers(): void {
    const layerIds = this.layers.map((layer) => layer.id);
    layerIds.forEach((id) => this.removeLayer(id));
  }

  /**
   * Reorder a layer to a new index
   */
  reorderLayer(layerId: string, newIndex: number): boolean {
    const currentIndex = this.getLayerIndex(layerId);
    if (currentIndex === -1) return false;

    const layer = this.layers[currentIndex];
    this.layers.splice(currentIndex, 1);

    const clampedIndex = Math.max(0, Math.min(newIndex, this.layers.length));
    this.layers.splice(clampedIndex, 0, layer);

    // Update z-indices
    this._updateZIndices();

    // Emit event
    this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_REORDERED, {
      layerId,
      layer,
      index: clampedIndex,
    });

    return true;
  }

  /**
   * Move layer up in the stack
   */
  moveLayerUp(layerId: string): boolean {
    const index = this.getLayerIndex(layerId);
    if (index === -1 || index === this.layers.length - 1) return false;

    return this.reorderLayer(layerId, index + 1);
  }

  /**
   * Move layer down in the stack
   */
  moveLayerDown(layerId: string): boolean {
    const index = this.getLayerIndex(layerId);
    if (index === -1 || index === 0) return false;

    return this.reorderLayer(layerId, index - 1);
  }

  /**
   * Move layer to top
   */
  moveLayerToTop(layerId: string): boolean {
    return this.reorderLayer(layerId, this.layers.length - 1);
  }

  /**
   * Move layer to bottom
   */
  moveLayerToBottom(layerId: string): boolean {
    return this.reorderLayer(layerId, 0);
  }

  /**
   * Update z-indices based on layer order
   */
  private _updateZIndices(): void {
    this.layers.forEach((layer, index) => {
      layer.zIndex = index;
    });
  }

  /**
   * Get layers sorted by z-index (for rendering)
   */
  getLayersSortedByZIndex(): Layer[] {
    return [...this.layers].sort((a, b) => a.zIndex - b.zIndex);
  }

  /**
   * Get visible layers sorted by z-index
   */
  getVisibleLayers(): Layer[] {
    return this.getLayersSortedByZIndex().filter((layer) => layer.visible);
  }

  /**
   * Get the layer at a specific point (world coordinates)
   */
  getLayerAtPoint(point: Vector2): Layer | null {
    // Check layers from top to bottom
    const layers = this.getLayersSortedByZIndex().reverse();

    for (const layer of layers) {
      if (layer.visible && !layer.locked && layer.hitTest(point)) {
        return layer;
      }
    }

    return null;
  }

  /**
   * Get all layers at a specific point
   */
  getLayersAtPoint(point: Vector2): Layer[] {
    return this.getLayersSortedByZIndex()
      .reverse()
      .filter((layer) => layer.visible && !layer.locked && layer.hitTest(point));
  }

  /**
   * Select a layer
   */
  selectLayer(layerId: string, addToSelection: boolean = false): boolean {
    const layer = this.getLayerById(layerId);
    if (!layer) return false;

    if (!addToSelection) {
      this.clearSelection();
    }

    if (!this.selectedLayerIds.has(layerId)) {
      this.selectedLayerIds.add(layerId);

      this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_SELECTED, {
        layerId,
        layer,
      });
    }

    return true;
  }

  /**
   * Deselect a layer
   */
  deselectLayer(layerId: string): boolean {
    if (this.selectedLayerIds.has(layerId)) {
      this.selectedLayerIds.delete(layerId);

      const layer = this.getLayerById(layerId);
      this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_DESELECTED, {
        layerId,
        layer: layer || undefined,
      });

      return true;
    }

    return false;
  }

  /**
   * Toggle layer selection
   */
  toggleLayerSelection(layerId: string): boolean {
    if (this.selectedLayerIds.has(layerId)) {
      return this.deselectLayer(layerId);
    } else {
      return this.selectLayer(layerId, true);
    }
  }

  /**
   * Select multiple layers
   */
  selectLayers(layerIds: string[], addToSelection: boolean = false): void {
    if (!addToSelection) {
      this.clearSelection();
    }

    layerIds.forEach((id) => this.selectLayer(id, true));
  }

  /**
   * Select all layers
   */
  selectAll(): void {
    this.layers.forEach((layer) => this.selectLayer(layer.id, true));
  }

  /**
   * Clear selection
   */
  clearSelection(): void {
    const selectedIds = [...this.selectedLayerIds];
    selectedIds.forEach((id) => this.deselectLayer(id));
  }

  /**
   * Check if a layer is selected
   */
  isLayerSelected(layerId: string): boolean {
    return this.selectedLayerIds.has(layerId);
  }

  /**
   * Get selected layer IDs
   */
  getSelectedLayerIds(): string[] {
    return [...this.selectedLayerIds];
  }

  /**
   * Get selected layers
   */
  getSelectedLayers(): Layer[] {
    return this.layers.filter((layer) => this.selectedLayerIds.has(layer.id));
  }

  /**
   * Get the number of selected layers
   */
  getSelectedCount(): number {
    return this.selectedLayerIds.size;
  }

  /**
   * Duplicate selected layers
   */
  duplicateSelectedLayers(): Layer[] {
    const selectedLayers = this.getSelectedLayers();
    const duplicated: Layer[] = [];

    this.clearSelection();

    selectedLayers.forEach((layer) => {
      const cloned = layer.clone();

      // Offset the cloned layer slightly
      cloned.position = cloned.position.add(new Vector2(10, 10));

      // Add the cloned layer after the original
      const originalIndex = this.getLayerIndex(layer.id);
      this.addLayerAt(cloned, originalIndex + 1);

      // Select the cloned layer
      this.selectLayer(cloned.id, true);

      duplicated.push(cloned);
    });

    return duplicated;
  }

  /**
   * Delete selected layers
   */
  deleteSelectedLayers(): Layer[] {
    const selectedIds = this.getSelectedLayerIds();
    const deleted: Layer[] = [];

    selectedIds.forEach((id) => {
      const layer = this.removeLayer(id);
      if (layer) {
        deleted.push(layer);
      }
    });

    return deleted;
  }

  /**
   * Lock a layer
   */
  lockLayer(layerId: string): boolean {
    const layer = this.getLayerById(layerId);
    if (!layer) return false;

    layer.locked = true;

    this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_LOCKED, {
      layerId,
      layer,
    });

    return true;
  }

  /**
   * Unlock a layer
   */
  unlockLayer(layerId: string): boolean {
    const layer = this.getLayerById(layerId);
    if (!layer) return false;

    layer.locked = false;

    this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_UNLOCKED, {
      layerId,
      layer,
    });

    return true;
  }

  /**
   * Set layer visibility
   */
  setLayerVisibility(layerId: string, visible: boolean): boolean {
    const layer = this.getLayerById(layerId);
    if (!layer) return false;

    layer.visible = visible;

    this.eventSystem.emit<LayerEventData>(CanvasEvent.LAYER_VISIBILITY_CHANGED, {
      layerId,
      layer,
    });

    return true;
  }

  /**
   * Show layer
   */
  showLayer(layerId: string): boolean {
    return this.setLayerVisibility(layerId, true);
  }

  /**
   * Hide layer
   */
  hideLayer(layerId: string): boolean {
    return this.setLayerVisibility(layerId, false);
  }

  /**
   * Find layers by name (case-insensitive, partial match)
   */
  findLayersByName(name: string): Layer[] {
    const searchTerm = name.toLowerCase();
    return this.layers.filter((layer) =>
      layer.name.toLowerCase().includes(searchTerm)
    );
  }

  /**
   * Serialize all layers to JSON
   */
  toJSON(): any[] {
    return this.layers.map((layer) => layer.toJSON());
  }

  /**
   * Clear and dispose all resources
   */
  dispose(): void {
    this.layers.forEach((layer) => layer.dispose());
    this.layers = [];
    this.selectedLayerIds.clear();
  }
}
