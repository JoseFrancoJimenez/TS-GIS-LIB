/** A layer that is turned on or off. */
type LayerParams = { layerId: string; visible: boolean };

/** The ids of all the layers in the order they are drawn in, the first on top. */
type LayerOrderParams = { order: string[] };

/**
 * How a layer of points is filtered: the points whose number is between the two
 * values, both included, stay, and the others are hidden.
 */
type LayerFilter = { lower: number; upper: number };

/** The filter of a layer, or `null` for none: all its points are shown. */
type FilterParams = { layerId: string; filter: LayerFilter | null };

/** A layer that could not be loaded, or that loads now. */
type LayerFailedParams = { layerId: string; failed: boolean };

/** A layer that is asked to load again. */
type LayerRetryParams = { layerId: string };

type AppStateEvents = {
    layerVisibilityChanged: LayerParams;
    layerOrderChanged: LayerOrderParams;
    filterChanged: FilterParams;
    layerFailedChanged: LayerFailedParams;
    layerRetryRequested: LayerRetryParams;
};

export type {
    LayerParams,
    LayerOrderParams,
    LayerFilter,
    FilterParams,
    LayerFailedParams,
    LayerRetryParams,
    AppStateEvents,
};
