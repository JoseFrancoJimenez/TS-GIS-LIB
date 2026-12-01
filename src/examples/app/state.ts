import type { LayerConfig } from './config';
import type {
    AppStateEvents,
    FilterParams,
    LayerFailedParams,
    LayerFilter,
    LayerOrderParams,
    LayerParams,
} from './state.types';
import { Evented } from '@/components';

/**
 * What the widgets of the app share: the layers, which of them are on, the
 * order they are drawn in, how they are filtered and which of them could not be
 * loaded. A widget changes it with `update...()` and hears the others' changes
 * with `on()`, so none of them knows the others: the table of contents does not
 * touch the map, and the map does not know the table of contents. It is the
 * state that tells each one what changed. The state is a singleton (`AppState`),
 * as a bus that all of them share: the widgets and the map (`AppMap`) listen to
 * it, and the map also tells it what only it knows (the layers that fail to
 * load). A class that listens takes another state when it is given one, which is
 * what the tests do.
 *
 * ```typescript
 * AppState.initializeLayers(appConfig.layers);
 *
 * // The one that turns a layer on tells the state...
 * AppState.updateLayerVisibility({ layerId: 'railways', visible: false });
 *
 * // ... and the ones that show it, or draw it, do as the state says.
 * AppState.on('layerVisibilityChanged', ({ layerId, visible }) => {
 *     // set the layer on the map, flip its switch
 * });
 * ```
 *
 * What it gives back is a copy: changing it does not change the state. Events
 * are only dispatched for what changes: setting a layer as it is, or the order
 * as it is, tells nobody. The exception is `retryLayer()`, which is a thing to
 * do, not something to read.
 */
class State extends Evented<AppStateEvents> {
    #layers = new Map<string, LayerConfig>();
    #order: string[] = [];
    /** How each filtered layer is filtered, in the order they were filtered. */
    #filters = new Map<string, LayerFilter>();
    #failed = new Set<string>();

    /**
     * Sets the layers, which replace the ones there were. The order they are
     * given in is the order they are drawn in, the first on top. A layer is on
     * unless its config says it is not. None is filtered, and none has failed.
     */
    initializeLayers(layers: readonly LayerConfig[]): void {
        this.#layers = new Map(
            layers.map((layer) => [
                layer.id,
                { ...structuredClone(layer), visible: layer.visible ?? true },
            ])
        );
        this.#order = layers.map((layer) => layer.id);
        this.#filters = new Map();
        this.#failed = new Set();
    }

    /** The config of a layer, with whether it is on now. Throws if there is none. */
    getLayer(layerId: string): LayerConfig {
        return structuredClone(this.#get(layerId));
    }

    /** The config of every layer, by id, in the order they are drawn in. */
    getLayers(): Map<string, LayerConfig> {
        return new Map(
            this.#order.map((id) => [id, structuredClone(this.#get(id))])
        );
    }

    /** The ids of all the layers in the order they are drawn in, the first on top. */
    getLayerOrder(): string[] {
        return [...this.#order];
    }

    /** Turns a layer on or off. Throws if there is no such layer. */
    updateLayerVisibility({ layerId, visible }: LayerParams): void {
        const layer = this.#get(layerId);
        if (layer.visible === visible) return;

        layer.visible = visible;
        this.emit('layerVisibilityChanged', { layerId, visible });
    }

    /**
     * Sets the order the layers are drawn in. It has to have every layer once,
     * and nothing else: it throws if it does not.
     */
    updateLayerOrder({ order }: LayerOrderParams): void {
        const known = [...this.#layers.keys()];
        const same =
            order.length === known.length &&
            new Set(order).size === order.length &&
            order.every((id) => this.#layers.has(id));
        if (!same) {
            throw new Error(
                `The order has to have each of the layers once: ${known.join(', ')}.`
            );
        }

        if (order.every((id, index) => id === this.#order[index])) return;

        this.#order = [...order];
        this.emit('layerOrderChanged', { order: [...order] });
    }

    /** How a layer is filtered, or `undefined` if it is not. Throws if there is no such layer. */
    getFilter(layerId: string): LayerFilter | undefined {
        this.#get(layerId);
        const filter = this.#filters.get(layerId);
        return filter && { ...filter };
    }

    /** How each layer that is filtered is filtered, by id, in the order they were filtered. */
    getFilters(): Map<string, LayerFilter> {
        return new Map(
            [...this.#filters].map(([layerId, filter]) => [
                layerId,
                { ...filter },
            ])
        );
    }

    /**
     * Filters a layer, or takes its filter off with `null`. Throws if there is
     * no such layer. Filtering it as it already is tells nobody.
     */
    updateFilter({ layerId, filter }: FilterParams): void {
        this.#get(layerId);
        const current = this.#filters.get(layerId);

        if (filter === null) {
            if (!current) return;

            this.#filters.delete(layerId);
            this.emit('filterChanged', { layerId, filter: null });
            return;
        }

        if (current?.lower === filter.lower && current.upper === filter.upper) {
            return;
        }

        this.#filters.set(layerId, {
            lower: filter.lower,
            upper: filter.upper,
        });
        this.emit('filterChanged', {
            layerId,
            filter: { lower: filter.lower, upper: filter.upper },
        });
    }

    /** Whether the layer could not be loaded. Throws if there is no such layer. */
    isLayerFailed(layerId: string): boolean {
        this.#get(layerId);
        return this.#failed.has(layerId);
    }

    /** The layers that could not be loaded, in the order they are drawn in. */
    getFailedLayers(): string[] {
        return this.#order.filter((id) => this.#failed.has(id));
    }

    /**
     * Says that a layer could not be loaded, or that it loads now. Throws if
     * there is no such layer. Saying what it already is tells nobody.
     */
    updateLayerFailed({ layerId, failed }: LayerFailedParams): void {
        this.#get(layerId);
        if (this.#failed.has(layerId) === failed) return;

        if (failed) this.#failed.add(layerId);
        else this.#failed.delete(layerId);
        this.emit('layerFailedChanged', { layerId, failed });
    }

    /**
     * Asks for a layer to be loaded again, such as one that failed. The state
     * keeps nothing: it is a thing to do, and whoever draws the layers does it.
     * Throws if there is no such layer.
     */
    retryLayer(layerId: string): void {
        this.#get(layerId);
        this.emit('layerRetryRequested', { layerId });
    }

    #get(layerId: string): LayerConfig {
        const layer = this.#layers.get(layerId);
        if (!layer) throw new Error(`Layer "${layerId}" is not in the state.`);
        return layer;
    }
}

/** The state of the app. */
const AppState = new State();

export { AppState, State };

export type {
    LayerParams,
    LayerOrderParams,
    LayerFilter,
    FilterParams,
    LayerFailedParams,
    LayerRetryParams,
    AppStateEvents,
} from './state.types';
