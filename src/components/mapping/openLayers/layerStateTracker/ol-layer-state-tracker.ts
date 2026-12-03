import {
    Map as OLMap,
    Layer,
    unByKey,
    VectorSource,
    type EventsKey,
} from '../ol-imports';
import {
    CLEAR_EVENTS,
    FULL_EXTENT,
    LOAD_END_EVENTS,
    LOAD_ERROR_EVENTS,
    LOAD_START_EVENTS,
    LOAD_TIMEOUT_MS,
} from './ol-layer-state-tracker.constants';
import type { MultiEventTarget } from './ol-layer-state-tracker.types';
import { Evented } from '@/components';

/**
 * Listens to several events of a target at once.
 *
 * @param target - What emits the events (a source, say).
 * @param types - The names of the events.
 * @param fn - What to call when any of them happens.
 * @returns The keys that stop the listening.
 */
const onAny = (target: object, types: string[], fn: () => void): EventsKey[] =>
    (target as MultiEventTarget).on(types, fn);

/**
 * Follows what the layers of an OpenLayers map load. It says `busy` when
 * something starts loading and `idle` when it is all over, `layerLoadSuccess` or
 * `layerLoadError` for each layer, and it can wait for a layer (`loadLayer()`).
 * A load that never ends is given up after a timeout, and the layer is reported
 * as failed.
 */
class LayerStateTracker extends Evented {
    /** The map whose layers are followed. */
    #map: OLMap;

    /** How many loads are in flight. */
    #pending = 0;

    /** Whether `busy` was said and `idle` was not. */
    #layersBusy = false;

    /** The wait before `idle` is said. */
    #idleTimer?: ReturnType<typeof setTimeout>;

    /** What stops the listening to the source of each tracked layer. */
    #olLayerListeners = new Map<Layer, EventsKey[]>();

    /** The `loadLayer()` of each layer that is loading. */
    #loadingLayers = new Map<Layer, Promise<void>>();

    /** The layers that have loaded. */
    #loadedLayers = new Set<Layer>();

    /** The loads of each tracked layer that are in flight, and the timer that gives them up. */
    #trackedLoads = new Map<
        Layer,
        { count: number; timer: ReturnType<typeof setTimeout> }
    >();

    /** @param map - The map whose layers are followed. */
    constructor(map: OLMap) {
        super();
        this.#map = map;
    }

    /**
     * Tracks source loading events for a layer.
     *
     * @param layer - The layer whose source should be tracked.
     * @param timeout - Timeout in milliseconds for an active load cycle.
     */
    track(layer: Layer, timeout = LOAD_TIMEOUT_MS): void {
        if (this.#olLayerListeners.has(layer)) return;

        const source = layer.getSource();
        if (!source) return;
        source.set('loadTimeoutMs', timeout);

        this.#olLayerListeners.set(layer, [
            ...onAny(source, LOAD_START_EVENTS, () =>
                this.#onLoadStart(layer, source, timeout)
            ),
            ...onAny(source, LOAD_END_EVENTS, () => this.#onLoadEnd(layer)),
            ...onAny(source, LOAD_ERROR_EVENTS, () => this.#onLoadError(layer)),
            ...onAny(source, CLEAR_EVENTS, () => this.#onClear(layer)),
        ]);
    }

    /**
     * A load of the layer ended: it is loaded, and it is told so.
     *
     * @param layer - The layer.
     */
    #onLoadEnd(layer: Layer): void {
        this.#finishTrackedLoad(layer);
        this.#loadedLayers.add(layer);
        this.emit('layerLoadSuccess', { layer });
    }

    /**
     * A load of the layer failed: it is told so.
     *
     * @param layer - The layer.
     */
    #onLoadError(layer: Layer): void {
        this.#finishTrackedLoad(layer);
        this.emit('layerLoadError', { layer });
    }

    /**
     * The source of the layer was emptied: the loads it waited for are over, and it is not loaded.
     *
     * @param layer - The layer.
     */
    #onClear(layer: Layer): void {
        this.#clearTrackedLoads(layer);
        this.invalidate(layer);
    }

    /**
     * A load of the layer started: it is pending, and a timer gives it up if
     * it never ends. Loads that start while another is in flight share the
     * timer of the first.
     *
     * @param layer - The layer.
     * @param source - Its source.
     * @param timeout - How long to wait, in milliseconds.
     */
    #onLoadStart(
        layer: Layer,
        source: NonNullable<ReturnType<Layer['getSource']>>,
        timeout: number
    ): void {
        this.#setPending(1);

        const trackedLoads = this.#trackedLoads.get(layer);
        if (trackedLoads) {
            trackedLoads.count++;
            return;
        }

        const timer = this.#scheduleLoadTimeout(layer, source, timeout, () => {
            const activeLoads = this.#trackedLoads.get(layer);
            if (!activeLoads || activeLoads.timer !== timer) return false;

            this.#trackedLoads.delete(layer);
            this.#setPending(-activeLoads.count);
            return true;
        });
        this.#trackedLoads.set(layer, { count: 1, timer });
    }

    /**
     * Counts loads of a layer as over, and stops the timer when none is left.
     *
     * @param layer - The layer.
     * @param count - How many loads are over.
     */
    #finishTrackedLoad(layer: Layer, count = 1): void {
        const trackedLoads = this.#trackedLoads.get(layer);
        if (!trackedLoads) return;

        trackedLoads.count -= count;
        this.#setPending(-count);

        if (trackedLoads.count > 0) return;

        clearTimeout(trackedLoads.timer);
        this.#trackedLoads.delete(layer);
    }

    /**
     * Counts every load of a layer as over.
     *
     * @param layer - The layer.
     */
    #clearTrackedLoads(layer: Layer): void {
        const trackedLoads = this.#trackedLoads.get(layer);
        if (trackedLoads) this.#finishTrackedLoad(layer, trackedLoads.count);
    }

    /**
     * Gives a load up if it takes `timeout` milliseconds. `onTimeout` undoes what
     * depends on the load and says whether the timeout still applies (it does
     * not if the load ended, or was replaced by another, in the meantime); if it
     * does, the source is told to abort the load and, when `reportError` is
     * set, the layer is reported as failed.
     *
     * @param layer - The layer.
     * @param source - Its source.
     * @param timeout - How long to wait, in milliseconds.
     * @param onTimeout - Undoes what depends on the load; says whether the timeout still applies.
     * @param reportError - Whether the layer is reported as failed.
     * @returns The timer.
     */
    #scheduleLoadTimeout(
        layer: Layer,
        source: NonNullable<ReturnType<Layer['getSource']>>,
        timeout: number,
        onTimeout: (error: Error) => boolean,
        reportError = true
    ): ReturnType<typeof setTimeout> {
        return setTimeout(() => {
            const error = new Error('Layer failed to load');
            if (!onTimeout(error)) return;

            const abortLoad = source.get('abortLoad');
            if (typeof abortLoad === 'function') abortLoad();
            if (reportError) this.emit('layerLoadError', { layer, error });
        }, timeout);
    }

    /**
     * Stops tracking the loading state of a layer, unsubscribing from its source events.
     *
     * @param layer - The layer.
     */
    untrack(layer: Layer): void {
        unByKey(this.#olLayerListeners.get(layer) ?? []);
        this.#olLayerListeners.delete(layer);
        this.#clearTrackedLoads(layer);
        this.invalidate(layer);
    }

    /**
     * Marks a layer as loaded without waiting for its source events.
     * This can be used for layers that are known to be loaded immediately.
     * Or when we add features to a vector layer programmatically and want to mark it as loaded.
     *
     * @param layer - The layer.
     */
    markLoaded(layer: Layer): void {
        this.#loadedLayers.add(layer);
    }

    /**
     * Updates the pending request count and emits busy/idle events as needed.
     * A positive delta indicates a new pending request, while a negative delta indicates a completed request.
     *
     * @param delta - How many requests started (positive) or ended (negative).
     */
    #setPending(delta: number): void {
        this.#pending = Math.max(0, this.#pending + delta);
        clearTimeout(this.#idleTimer);

        // if there are pending requests, emit busy event if not already busy
        if (this.#pending > 0) {
            if (!this.#layersBusy) {
                this.#layersBusy = true;

                this.emit('busy', {
                    description: 'Map is busy',
                    details: null,
                });
            }
            return;
        }

        // Idle comes on the next turn of the event loop, not at once: a load that
        // starts as the last one ends (the next tile, say) keeps the map busy
        // instead of making it blink between busy and idle.
        if (this.#layersBusy) {
            this.#idleTimer = setTimeout(() => {
                this.#layersBusy = false;

                this.emit('idle', {
                    description: 'Map is idle',
                    details: null,
                });
            });
        }
    }

    /**
     * Forgets that a layer is loaded or loading, so that the next `loadLayer()`
     * asks for its data again.
     *
     * @param layer - The layer.
     */
    invalidate(layer: Layer): void {
        this.#loadedLayers.delete(layer);
        this.#loadingLayers.delete(layer);
    }

    /** Cleans up all tracked layers and their event listeners. */
    dispose(): void {
        for (const keys of this.#olLayerListeners.values()) unByKey(keys);
        this.#olLayerListeners.clear();
        for (const trackedLoads of this.#trackedLoads.values()) {
            clearTimeout(trackedLoads.timer);
        }
        this.#trackedLoads.clear();
        this.#loadingLayers.clear();
        this.#loadedLayers.clear();
        clearTimeout(this.#idleTimer);
    }

    /**
     * Loads a layer, returning a promise that resolves when the layer is loaded.
     * If the layer is already loaded, the promise resolves immediately.
     * If the layer is already loading, the existing promise is returned.
     *
     * @param layer - The layer.
     * @returns A promise that resolves when the layer has loaded, and rejects if it fails.
     */
    loadLayer(layer: Layer): Promise<void> {
        const cached = this.#loadingLayers.get(layer);
        if (cached) return cached;

        const promise = this.#doLoad(layer).catch((err) => {
            this.#loadingLayers.delete(layer);
            throw err;
        });

        this.#loadingLayers.set(layer, promise);
        return promise;
    }

    /**
     * Internal method to load a layer, subscribing to its source events and resolving when the layer is loaded.
     * If the layer is not a vector layer, it resolves immediately.
     * If the layer is already loaded, it resolves immediately.
     *
     * @param layer - The layer.
     * @param timeout - How long to wait, in milliseconds.
     * @returns A promise that resolves when the layer has loaded, and rejects if it fails or times out.
     */
    #doLoad(layer: Layer, timeout = LOAD_TIMEOUT_MS): Promise<void> {
        const source = layer.getSource();
        if (!(source instanceof VectorSource)) return Promise.resolve();
        if (this.#loadedLayers.has(layer)) return Promise.resolve();
        if (!this.#olLayerListeners.has(layer)) {
            source.set('loadTimeoutMs', timeout);
        }

        return new Promise<void>((resolve, reject) => {
            let started = false;
            let settled = false;

            const done = (err?: Error): void => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                unByKey(keys);
                if (err) return reject(err);
                this.#loadedLayers.add(layer);
                resolve();
            };

            const keys = [
                ...onAny(source, LOAD_START_EVENTS, () => {
                    started = true;
                }),
                ...onAny(source, LOAD_END_EVENTS, () => done()),
                ...onAny(source, LOAD_ERROR_EVENTS, () =>
                    done(new Error('Layer failed to load'))
                ),
            ];

            const timer = this.#scheduleLoadTimeout(
                layer,
                source,
                timeout,
                (error) => {
                    done(error);
                    return true;
                },
                !this.#olLayerListeners.has(layer)
            );

            source.loadFeatures(
                FULL_EXTENT,
                1,
                this.#map.getView().getProjection()
            );

            if (!started) done();
        });
    }
}

export { LayerStateTracker };
