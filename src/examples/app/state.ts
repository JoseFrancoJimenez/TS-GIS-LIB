import type { LayerConfig } from './config';
import { Evented } from '@/components';

/** A layer that is turned on or off. */
type LayerParams = { layerId: string; visible: boolean };

/** The ids of all the layers in the order they are drawn in, the first on top. */
type LayerOrderParams = { order: string[] };

/**
 * The filter of a layer: `filterFn` says which features stay (the others are
 * hidden), and `reset` has all of them again.
 */
type FilterParams = {
    layerId: string;
    filterFn?: (feature: object) => boolean;
    reset?: boolean;
};

type AppStateEvents = {
    layerVisibilityChanged: LayerParams;
    layerOrderChanged: LayerOrderParams;
    filterChanged: FilterParams;
};

/**
 * What the widgets of the app share: the layers, which of them are on, the
 * order they are drawn in and how they are filtered. A widget changes it with `update...()` and hears the
 * others' changes with `on()`, so none of them knows the others: the table of
 * contents does not touch the map, and the map does not know the table of
 * contents. It is the state that tells each one what changed.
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
 * as it is, tells nobody.
 */
class State extends Evented<AppStateEvents> {
    #layers = new Map<string, LayerConfig>();
    #order: string[] = [];

    /**
     * Sets the layers, which replace the ones there were. The order they are
     * given in is the order they are drawn in, the first on top. A layer is on
     * unless its config says it is not.
     */
    initializeLayers(layers: readonly LayerConfig[]): void {
        this.#layers = new Map(
            layers.map((layer) => [
                layer.id,
                { ...structuredClone(layer), visible: layer.visible ?? true },
            ])
        );
        this.#order = layers.map((layer) => layer.id);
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

    /**
     * Filters a layer: tells whoever draws it which features to show, or to show
     * them all again. The state does not keep it: it is a thing to do, not
     * something to read. Throws if there is no such layer.
     */
    updateFilter(params: FilterParams): void {
        this.#get(params.layerId);
        this.emit('filterChanged', params);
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
export type { AppStateEvents, LayerParams, LayerOrderParams, FilterParams };
