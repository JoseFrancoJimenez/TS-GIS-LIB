import type { Subscription } from '@/components';
import type { MapUIShell } from '@/ui/mapShell';

/** Construction options for an LibMap instance. */
interface MapConfig {
    /** Initial map center as `[longitude, latitude]` in `EPSG:4326`. */
    center?: [number, number];
    /** Initial zoom level. */
    zoom?: number;
    /** EPSG code for the map projection. Defaults to `'EPSG:3857'`. */
    projection?: string;
    /** Hard pan boundary for the view extent. */
    extent?: [number, number, number, number];
    /** When true, only the center point is constrained to the extent (not the full view). */
    constrainOnlyCenter?: boolean;
    /** Minimum allowed zoom level. */
    minZoom?: number;
    /** Maximum allowed zoom level. */
    maxZoom?: number;
    /**
     * Whether the map draws the zoom buttons of its engine. They are there by
     * default; a page that has the `ZoomControl` widget turns them off.
     */
    zoomControl?: boolean;
}

/** Initial home information for the map. */
type HomeInfo = {
    center: [number, number];
    zoom: number;
};

/** Filter function for a layer renderer. */
type LayerRendererFilter = {
    layerId: string;
    /** Whether a feature is shown. To show them all again, reset the filter of the layer. */
    filterFn: (feature: object) => boolean;
};

interface LibMapEvents {
    /** Fired after a layer is registered and added to the OL map. */
    layerAdded: { layer: unknown };
    /** Fired after a layer is removed from the OL map and its subscriptions cleaned up. */
    layerRemoved: { layer: unknown };
    /** Fired when a tracked layer source reports a failed load. */
    layerLoadError: { layerId: string; error: LayerLoadError };
    /** Fired when a tracked layer load succeeds. */
    layerLoadSuccess: { layerId: string };
    /** Current load failures, maintained by the map implementation. */
    layerLoadErrorsChanged: { errors: LayerLoadError[] };
    /** Fired when the map becomes busy. */
    busy: { description: string; details: unknown };
    /** Fired when the map returns to idle. */
    idle: { description: string; details: unknown };
    /** Fired, as it happens, when what the map shows changes: its zoom, its centre or its size. */
    viewChanged: Record<string, never>;
}

/** Minimal display metadata for a failed map layer. */
interface LayerLoadError {
    layerId: string;
}

/** The map extent as `[minX, minY, maxX, maxY]` in the map projection. */
type MapExtent = [number, number, number, number];

/** Options for `LibMap.addLayer`. */
interface AddLayerOptions {
    index?: number;
    track?: boolean;
}

/** What the scale line measures in. */
type ScaleLineUnits = 'degrees' | 'imperial' | 'us' | 'nautical' | 'metric';

/** Options for `LibMap.addScaleLine`. */
interface ScaleLineOptions {
    /** What the scale line measures in. Defaults to `'metric'`. */
    units?: ScaleLineUnits;
    /** The least width of the line, in pixels. */
    minWidth?: number;
    /** The most width of the line, in pixels. */
    maxWidth?: number;
}

/** Options for `LibMap.zoomToExtent`. */
interface ZoomToExtentOptions {
    /** The most the map zooms in. */
    maxZoom?: number;
    /** The margin around the extent, in pixels: top, right, bottom, left. */
    padding?: [number, number, number, number];
    /** How long the view takes, in milliseconds. */
    duration?: number;
}

/** The least and the most the map can zoom. */
interface ZoomRange {
    min: number;
    max: number;
}

/** Interface for the map library implementation. */
interface LibMap {
    /**
     * Mounts the map into `target`. If it is a `MapUIShell` it is used as is,
     * otherwise a shell is created inside it.
     */
    mount(target: string | HTMLElement): void;
    /** Releases the map canvas and detaches the shell. */
    unmount(): void;
    /**
     * Releases everything the map holds: it is taken out of the page, it stops
     * following the layers and the map of the engine is disposed. The map is
     * not to be used afterwards. Calling it again does nothing.
     */
    destroy(): void;
    /** Shell hosting the map. Throws before `mount()`. */
    readonly shell: MapUIShell;
    setBaseMap(layer: unknown): void;
    showAttribution(visible: boolean): void;
    /** Adds a scale line to the map. Remove the subscription to take it off. */
    addScaleLine(options?: ScaleLineOptions): Subscription;
    addLayer(layer: unknown, id: string, options?: AddLayerOptions): void;
    removeLayer(id: string): void;
    getLayer(id: string): unknown;
    getLayerLoadErrors(): LayerLoadError[];
    /**
     * Asks a layer to load again, such as one that failed: it forgets what it
     * has and requests it anew. When it loads, its error goes away, as it does
     * when a layer loads the first time. Throws if there is no such layer.
     */
    retryLayer(id: string): void;
    applyLayerRendererFilter(params: LayerRendererFilter): Promise<void>;
    resetLayerRendererFilter(layerId: string): void;
    hitTest(
        pixel: [number, number],
        targetLayers?: string[]
    ): Map<string, unknown[]>;
    zoomToExtent(extent: MapExtent, options?: ZoomToExtentOptions): void;
    zoomToHome(): void;
    zoomTo(longitude: number, latitude: number, zoom?: number): void;
    /** How zoomed in the map is now. */
    getZoom(): number;
    /** Sets the zoom, at once and without animation: the slider calls it as it moves. */
    setZoom(zoom: number): void;
    /**
     * Zooms in (a positive `delta`) or out (a negative one) by that many levels,
     * with an animation: what the zoom buttons do. It stops where the map can
     * go no further.
     */
    zoomBy(delta: number): void;
    /** The least and the most the map can really zoom, now (it depends on its size). */
    getZoomRange(): ZoomRange;
    /**
     * `viewChanged` is the map's own event for any change of what the map shows
     * (the zoom, where its centre is, or its size), as it happens: a widget
     * that follows the view listens to it.
     */
    on(event: string, handler: (payload: object) => void): Subscription;
    once(event: string, handler: (payload: object) => void): Subscription;
    getProjection(): unknown;
}

export type {
    MapConfig,
    HomeInfo,
    LayerRendererFilter,
    LibMap,
    LibMapEvents,
    LayerLoadError,
    MapExtent,
    Subscription,
    AddLayerOptions,
    ScaleLineOptions,
    ScaleLineUnits,
    ZoomRange,
    ZoomToExtentOptions,
};
