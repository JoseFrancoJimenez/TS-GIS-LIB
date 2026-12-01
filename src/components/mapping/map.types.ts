import type { Subscription } from '@/components';
import type { MapUIShell } from '@/ui/mapShell/map-shell';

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
}

/** Initial home information for the map. */
type HomeInfo = {
    center: [number, number];
    zoom: number | undefined;
};

/** Filter function for a layer renderer. */
type LayerRendererFilter = {
    layerId: string;
    filterFn?: (feature: object) => boolean;
};

interface LibMapEvents {
    /** Fired after a layer is registered and added to the OL map. */
    'layer:added': { layer: unknown };
    /** Fired after a layer is removed from the OL map and its subscriptions cleaned up. */
    'layer:removed': { layer: unknown };
    /** Fired when a tracked layer source reports a failed load. */
    'layer:loaderror': { layerId: string; error: LayerLoadError };
    /** Fired when a tracked layer load succeeds. */
    'layer:loadsuccess': { layerId: string };
    /** Current load failures, maintained by the map implementation. */
    layerLoadErrorsChanged: { errors: LayerLoadError[] };
    /** Fired when the map becomes busy. */
    busy: { description: string; details: unknown };
    /** Fired when the map returns to idle. */
    idle: { description: string; details: unknown };
    /** Fired when a drawing interaction starts. */
    drawingStarted: { feature: unknown; source: unknown; event: unknown };
    /** Fired when a drawing interaction finishes. */
    drawingFinished: { feature: unknown; source: unknown; event: unknown };
    /** Fired, as it happens, when what the map shows changes: its zoom, its centre or its size. */
    viewchange: Record<string, never>;
    /** Fired when a drawing interaction is stopped. */
    drawingStopped: { feature: unknown; source: unknown; event: unknown };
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
    /** Shell hosting the map. Throws before `mount()`. */
    readonly shell: MapUIShell;
    setBaseMap(layer: unknown): void;
    showAttribution(visible: boolean): void;
    addLayer(layer: unknown, id: string, options?: AddLayerOptions): void;
    removeLayer(id: string): void;
    getLayer(id: string): unknown;
    getLayerLoadErrors(): LayerLoadError[];
    applyLayerRendererFilter(params: unknown): Promise<void>;
    resetLayerRendererFilter(layerId: string): void;
    hitTest(
        pixel: [number, number],
        targetLayers?: string[]
    ): Map<string, unknown[]>;
    zoomToExtent(extent: MapExtent, options: unknown): void;
    zoomToHome(): void;
    zoomTo(longitude: number, latitude: number, zoom?: number): void;
    /** How zoomed in the map is now. */
    getZoom(): number;
    /** Sets the zoom, at once and without animation: the slider calls it as it moves. */
    setZoom(zoom: number): void;
    /** The least and the most the map can really zoom, now (it depends on its size). */
    getZoomRange(): ZoomRange;
    /**
     * How many metres of the ground a pixel of the map covers at its centre:
     * what a scale line needs to say how far across a bar of pixels is.
     */
    getGroundResolution(): number;
    /**
     * `viewchange` is the map's own event for any change of what the map shows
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
    ZoomRange,
};
