import type BaseLayer from 'ol/layer/Base.js';
import { createLayer } from './layer-factory';
import { createRangeFilter } from './range-filter';
import type {
    FilterParams,
    LayerOrderParams,
    LayerParams,
    LayerRetryParams,
    State,
} from '../state';
import type { LayerLoadError, LibMap } from '@/components/mapping';

/**
 * Puts the layers of the state on the map, and has the map do what the state
 * says from then on: a layer that is turned on or off is shown or hidden, a new
 * order is the order they are drawn in (the first one on top), a layer that is
 * filtered shows only the points that the filter lets through, and a layer that
 * is asked to be retried is loaded again.
 *
 * It also tells the state what the map says: the layers that it could not load
 * (`layerLoadErrorsChanged`), so that the widgets know them from the state, as
 * they know everything else.
 *
 * It is the only part of the app that knows both the state and the map. The
 * layers are drawn above the base map of the map (which is under all of them)
 * by their `zIndex`, from 1 for the one at the bottom.
 */
const connectMapLayers = (map: LibMap, state: State): void => {
    const layers = new Map<string, BaseLayer>();

    for (const [id, config] of state.getLayers()) {
        const layer = createLayer(config);
        layers.set(id, layer);
        map.addLayer(layer, id, { track: true });
    }

    /** The first one is on top of the others: it has the highest `zIndex`. */
    const stack = (order: readonly string[]): void => {
        order.forEach((id, index) =>
            layers.get(id)?.setZIndex(order.length - index)
        );
    };

    const onLayerOrderChanged = ({ order }: LayerOrderParams): void =>
        stack(order);

    const onLayerVisibilityChanged = ({
        layerId,
        visible,
    }: LayerParams): void => layers.get(layerId)?.setVisible(visible);

    /**
     * A layer that cannot load has no points to filter: the map already says so
     * (it is one of the layers that failed), so it is not said twice here.
     */
    const onFilterChanged = ({ layerId, filter }: FilterParams): void => {
        if (!filter) {
            map.resetLayerRendererFilter(layerId);
            return;
        }

        const config = state.getLayer(layerId);
        if (config.type !== 'vector') return;

        const filterFn = createRangeFilter(config.variable.id, filter);
        map.applyLayerRendererFilter({ layerId, filterFn }).catch(() => {});
    };

    const onLayerRetryRequested = ({ layerId }: LayerRetryParams): void =>
        map.retryLayer(layerId);

    /** The layers that the map could not load are the ones that failed, and no others. */
    const syncFailed = (errors: readonly LayerLoadError[]): void => {
        const failed = new Set(errors.map(({ layerId }) => layerId));
        for (const layerId of state.getLayerOrder()) {
            state.updateLayerFailed({ layerId, failed: failed.has(layerId) });
        }
    };

    const onLayerLoadErrorsChanged = (payload: object): void =>
        syncFailed((payload as { errors: LayerLoadError[] }).errors);

    stack(state.getLayerOrder());
    syncFailed(map.getLayerLoadErrors());
    state.on('layerOrderChanged', onLayerOrderChanged);
    state.on('layerVisibilityChanged', onLayerVisibilityChanged);
    state.on('filterChanged', onFilterChanged);
    state.on('layerRetryRequested', onLayerRetryRequested);
    map.on('layerLoadErrorsChanged', onLayerLoadErrorsChanged);
};

export { connectMapLayers };
