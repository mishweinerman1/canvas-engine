/**
 * Event listener function type
 */
export type EventListener<T = any> = (data: T) => void;

/**
 * Event types for the canvas engine
 */
export enum CanvasEvent {
  // Layer events
  LAYER_ADDED = 'layer:added',
  LAYER_REMOVED = 'layer:removed',
  LAYER_UPDATED = 'layer:updated',
  LAYER_SELECTED = 'layer:selected',
  LAYER_DESELECTED = 'layer:deselected',
  LAYER_REORDERED = 'layer:reordered',
  LAYER_LOCKED = 'layer:locked',
  LAYER_UNLOCKED = 'layer:unlocked',
  LAYER_VISIBILITY_CHANGED = 'layer:visibility:changed',

  // Viewport events
  VIEWPORT_CHANGED = 'viewport:changed',
  VIEWPORT_ZOOM_CHANGED = 'viewport:zoom:changed',
  VIEWPORT_PAN_CHANGED = 'viewport:pan:changed',

  // Grid events
  GRID_TOGGLED = 'grid:toggled',
  GRID_SIZE_CHANGED = 'grid:size:changed',
  GRID_SNAP_TOGGLED = 'grid:snap:toggled',

  // Tool events
  TOOL_CHANGED = 'tool:changed',
  TOOL_ACTION = 'tool:action',

  // Canvas events
  CANVAS_RENDERED = 'canvas:rendered',
  CANVAS_RESIZED = 'canvas:resized',

  // History events (for undo/redo)
  HISTORY_UNDO = 'history:undo',
  HISTORY_REDO = 'history:redo',
  HISTORY_CHANGED = 'history:changed',

  // Export events
  EXPORT_STARTED = 'export:started',
  EXPORT_COMPLETED = 'export:completed',
  EXPORT_FAILED = 'export:failed',
}

/**
 * Event data interfaces
 */
export interface LayerEventData {
  layerId: string;
  layer?: any;
  index?: number;
}

export interface ViewportEventData {
  zoom?: number;
  pan?: { x: number; y: number };
}

export interface GridEventData {
  size?: number;
  visible?: boolean;
  snapEnabled?: boolean;
}

export interface ToolEventData {
  toolName: string;
  action?: string;
  data?: any;
}

/**
 * Event system for managing application-wide events
 * Designed for future WebSocket integration for real-time collaboration
 */
export class EventSystem {
  private listeners: Map<string, Set<EventListener>> = new Map();
  private oneTimeListeners: Map<string, Set<EventListener>> = new Map();
  private eventQueue: Array<{ event: string; data: any }> = [];
  private isProcessing: boolean = false;

  // For debugging and monitoring
  private eventHistory: Array<{ event: string; timestamp: number; data: any }> = [];
  private maxHistorySize: number = 100;
  private enableHistory: boolean = false;

  constructor(options?: { enableHistory?: boolean; maxHistorySize?: number }) {
    this.enableHistory = options?.enableHistory ?? false;
    this.maxHistorySize = options?.maxHistorySize ?? 100;
  }

  /**
   * Subscribe to an event
   */
  on<T = any>(event: string, listener: EventListener<T>): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
  }

  /**
   * Subscribe to an event (one-time only)
   */
  once<T = any>(event: string, listener: EventListener<T>): void {
    if (!this.oneTimeListeners.has(event)) {
      this.oneTimeListeners.set(event, new Set());
    }
    this.oneTimeListeners.get(event)!.add(listener);
  }

  /**
   * Unsubscribe from an event
   */
  off<T = any>(event: string, listener: EventListener<T>): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.listeners.delete(event);
      }
    }

    const oneTimeListeners = this.oneTimeListeners.get(event);
    if (oneTimeListeners) {
      oneTimeListeners.delete(listener);
      if (oneTimeListeners.size === 0) {
        this.oneTimeListeners.delete(event);
      }
    }
  }

  /**
   * Emit an event synchronously
   */
  emit<T = any>(event: string, data?: T): void {
    // Record event in history if enabled
    if (this.enableHistory) {
      this._recordEvent(event, data);
    }

    // Call regular listeners
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach((listener) => {
        try {
          listener(data);
        } catch (error) {
          console.error(`Error in event listener for "${event}":`, error);
        }
      });
    }

    // Call one-time listeners and remove them
    const oneTimeListeners = this.oneTimeListeners.get(event);
    if (oneTimeListeners) {
      oneTimeListeners.forEach((listener) => {
        try {
          listener(data);
        } catch (error) {
          console.error(`Error in one-time event listener for "${event}":`, error);
        }
      });
      this.oneTimeListeners.delete(event);
    }
  }

  /**
   * Emit an event asynchronously (queued)
   */
  emitAsync<T = any>(event: string, data?: T): void {
    this.eventQueue.push({ event, data });
    if (!this.isProcessing) {
      this._processQueue();
    }
  }

  /**
   * Process the event queue
   */
  private async _processQueue(): Promise<void> {
    this.isProcessing = true;

    while (this.eventQueue.length > 0) {
      const { event, data } = this.eventQueue.shift()!;
      this.emit(event, data);

      // Allow other operations to run
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    this.isProcessing = false;
  }

  /**
   * Remove all listeners for an event
   */
  removeAllListeners(event?: string): void {
    if (event) {
      this.listeners.delete(event);
      this.oneTimeListeners.delete(event);
    } else {
      this.listeners.clear();
      this.oneTimeListeners.clear();
    }
  }

  /**
   * Get the number of listeners for an event
   */
  listenerCount(event: string): number {
    const regularCount = this.listeners.get(event)?.size ?? 0;
    const oneTimeCount = this.oneTimeListeners.get(event)?.size ?? 0;
    return regularCount + oneTimeCount;
  }

  /**
   * Get all event names that have listeners
   */
  eventNames(): string[] {
    const names = new Set<string>();
    this.listeners.forEach((_, event) => names.add(event));
    this.oneTimeListeners.forEach((_, event) => names.add(event));
    return Array.from(names);
  }

  /**
   * Record an event in history (for debugging)
   */
  private _recordEvent(event: string, data: any): void {
    this.eventHistory.push({
      event,
      timestamp: Date.now(),
      data,
    });

    // Trim history if it exceeds max size
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  /**
   * Get event history (for debugging)
   */
  getEventHistory(): Array<{ event: string; timestamp: number; data: any }> {
    return [...this.eventHistory];
  }

  /**
   * Clear event history
   */
  clearHistory(): void {
    this.eventHistory = [];
  }

  /**
   * Enable/disable event history
   */
  setHistoryEnabled(enabled: boolean): void {
    this.enableHistory = enabled;
    if (!enabled) {
      this.clearHistory();
    }
  }

  /**
   * Create a scoped event emitter (useful for namespaced events)
   */
  createScope(namespace: string): ScopedEventEmitter {
    return new ScopedEventEmitter(this, namespace);
  }

  /**
   * Wait for an event to be emitted (returns a promise)
   */
  waitFor<T = any>(event: string, timeout?: number): Promise<T> {
    return new Promise((resolve, reject) => {
      let timeoutId: number | undefined;

      const listener = (data: T) => {
        if (timeoutId !== undefined) {
          clearTimeout(timeoutId);
        }
        resolve(data);
      };

      this.once(event, listener);

      if (timeout !== undefined) {
        timeoutId = window.setTimeout(() => {
          this.off(event, listener);
          reject(new Error(`Timeout waiting for event "${event}"`));
        }, timeout);
      }
    });
  }

  /**
   * Dispose of the event system
   */
  dispose(): void {
    this.removeAllListeners();
    this.eventQueue = [];
    this.clearHistory();
  }
}

/**
 * Scoped event emitter for namespaced events
 */
export class ScopedEventEmitter {
  constructor(
    private eventSystem: EventSystem,
    private namespace: string
  ) {}

  private _scopeEvent(event: string): string {
    return `${this.namespace}:${event}`;
  }

  on<T = any>(event: string, listener: EventListener<T>): void {
    this.eventSystem.on(this._scopeEvent(event), listener);
  }

  once<T = any>(event: string, listener: EventListener<T>): void {
    this.eventSystem.once(this._scopeEvent(event), listener);
  }

  off<T = any>(event: string, listener: EventListener<T>): void {
    this.eventSystem.off(this._scopeEvent(event), listener);
  }

  emit<T = any>(event: string, data?: T): void {
    this.eventSystem.emit(this._scopeEvent(event), data);
  }

  emitAsync<T = any>(event: string, data?: T): void {
    this.eventSystem.emitAsync(this._scopeEvent(event), data);
  }
}

/**
 * Global event system instance (singleton)
 */
export const globalEventSystem = new EventSystem({ enableHistory: false });
