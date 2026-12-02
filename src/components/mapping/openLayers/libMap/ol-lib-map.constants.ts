/** Id of the layer that is the base map. */
const BASE_MAP_ID = 'base-map';

/**
 * The events the map emits itself (the names of `LibMapEvents` that it fires).
 * Any other event name is passed on to OpenLayers.
 */
const OWN_EVENTS: ReadonlySet<string> = new Set([
    'layerAdded',
    'layerRemoved',
    'layerLoadError',
    'layerLoadSuccess',
    'layerLoadErrorsChanged',
    'busy',
    'idle',
    'viewChanged',
]);

/** How long the view takes to go to a place or to an extent, in milliseconds. */
const GO_TO_DURATION_MS = 1000;

/** How long the view takes to zoom in or out by some levels, in milliseconds. */
const ZOOM_BY_DURATION_MS = 250;

/** The zoom `zoomTo()` goes to unless it is told another. */
const DEFAULT_ZOOM_TO_ZOOM = 14;

/** The most `zoomToExtent()` zooms in unless it is told another. */
const DEFAULT_FIT_MAX_ZOOM = 14;

/** The margin `zoomToExtent()` leaves around the extent, in pixels: top, right, bottom, left. */
const DEFAULT_FIT_PADDING: [number, number, number, number] = [24, 24, 24, 24];

export {
    BASE_MAP_ID,
    OWN_EVENTS,
    GO_TO_DURATION_MS,
    ZOOM_BY_DURATION_MS,
    DEFAULT_ZOOM_TO_ZOOM,
    DEFAULT_FIT_MAX_ZOOM,
    DEFAULT_FIT_PADDING,
};
