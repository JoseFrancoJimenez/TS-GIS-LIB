import type { Geometry } from 'geojson';

/** A layer that is turned on or off. */
type LayerParams = { layerId: string; visible: boolean };

/**
 * How a layer of points is filtered: the points whose number is between the two
 * values, both included, stay, and the others are hidden.
 */
type LayerFilter = { lower: number; upper: number };

/** The filter of a layer, or `null` for none: all its points are shown. */
type FilterParams = { layerId: string; filter: LayerFilter | null };

/** A layer that could not be loaded, or that loads now. */
type LayerFailedParams = { layerId: string; failed: boolean };

/**
 * The area of interest the user has applied, as a GeoJSON geometry in longitude
 * and latitude, or `null` for none.
 */
type AoiParams = { aoi: Geometry | null };

/** A layer that is asked to load again. */
type LayerRetryParams = { layerId: string };

type AppStateEvents = {
    aoiChanged: AoiParams;
    layerVisibilityChanged: LayerParams;
    filterChanged: FilterParams;
    layerFailedChanged: LayerFailedParams;
    layerRetryRequested: LayerRetryParams;
};

export type {
    AoiParams,
    LayerParams,
    LayerFilter,
    FilterParams,
    LayerFailedParams,
    LayerRetryParams,
    AppStateEvents,
};
