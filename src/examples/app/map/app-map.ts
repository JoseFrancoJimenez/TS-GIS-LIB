import { createLayer } from './layer-factory';
import { createRangeFilter } from './range-filter';
import { AppState } from '../state';
import type {
    FilterParams,
    LayerParams,
    LayerRetryParams,
    State,
} from '../state';
import type { Subscription } from '@/components';
import { OlLibMap } from '@/components/mapping';
import type { LayerLoadError, MapConfig } from '@/components/mapping';

/**
 * The map of the app: an `OlLibMap` that draws the layers of the state and does
 * what the state says from then on, so that nothing has to connect it to the
 * widgets. It listens to the state, as the widgets do, and the widgets never
 * touch it.
 *
 * - It puts the layers of the state on the map when it is made (the state has to
 *   have them: `initializeLayers()`), above the base map of `OlLibMap`, which is
 *   under all of them, by their `zIndex`, from 1 for the one at the bottom.
 * - A layer that is turned on or off is shown or hidden, a layer that is
 *   filtered shows only the points that the filter lets through, and a layer
 *   that is asked to be retried is loaded again.
 * - It tells the state what only it knows: the layers that it could not load
 *   (`layerLoadErrorsChanged`), so that the widgets know them from the state, as
 *   they know everything else.
 *
 * The state is the one of the app (`AppState`) unless it is given another. It
 * listens to it until `destroy()`: the state outlives the map, so a map that is
 * let go of without it would go on answering to the state.
 */
class AppMap extends OlLibMap {
    #state: State;
    #subscriptions: Subscription[];

    constructor(config: MapConfig, state: State = AppState) {
        super(config);
        this.#state = state;

        for (const [id, layer] of state.getLayers()) {
            this.addLayer(createLayer(layer), id, { track: true });
        }
        this.#stack(state.getLayerOrder());

        this.#subscriptions = [
            state.on('layerVisibilityChanged', this.#onLayerVisibilityChanged),
            state.on('filterChanged', this.#onFilterChanged),
            state.on('layerRetryRequested', this.#onLayerRetryRequested),
            this.on('layerLoadErrorsChanged', this.#onLayerLoadErrorsChanged),
        ];
    }

    /** Stops listening to the state, and releases what the map holds. */
    override destroy(): void {
        for (const subscription of this.#subscriptions) subscription.remove();
        super.destroy();
    }

    /** The first one is on top of the others: it has the highest `zIndex`. */
    #stack(order: readonly string[]): void {
        order.forEach((id, index) =>
            this.getLayer(id).setZIndex(order.length - index)
        );
    }

    #onLayerVisibilityChanged = ({ layerId, visible }: LayerParams): void => {
        this.getLayer(layerId).setVisible(visible);
    };

    /**
     * A layer that cannot load has no points to filter: the map already says so
     * (it is one of the layers that failed), so it is not said twice here.
     */
    #onFilterChanged = ({ layerId, filter }: FilterParams): void => {
        if (!filter) {
            this.resetLayerRendererFilter(layerId);
            return;
        }

        const config = this.#state.getLayer(layerId);
        if (config.type !== 'vector') return;

        const filterFn = createRangeFilter(config.variable.id, filter);
        this.applyLayerRendererFilter({ layerId, filterFn }).catch(() => {});
    };

    #onLayerRetryRequested = ({ layerId }: LayerRetryParams): void => {
        this.retryLayer(layerId);
    };

    /** The layers that the map could not load are the ones that failed, and no others. */
    #onLayerLoadErrorsChanged = (payload: object): void => {
        const { errors } = payload as { errors: LayerLoadError[] };
        const failed = new Set(errors.map(({ layerId }) => layerId));

        for (const layerId of this.#state.getLayerOrder()) {
            this.#state.updateLayerFailed({
                layerId,
                failed: failed.has(layerId),
            });
        }
    };
}

export { AppMap };
