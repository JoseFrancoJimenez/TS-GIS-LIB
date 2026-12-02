// @vitest-environment jsdom
import Feature from 'ol/Feature.js';
import OLMap from 'ol/Map.js';
import View from 'ol/View.js';
import type { FeatureLoader } from 'ol/featureloader.js';
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import VectorSource from 'ol/source/Vector.js';
import XYZ from 'ol/source/XYZ.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import { LayerStateTracker } from '@/components/mapping/openLayers/layerStateTracker/ol-layer-state-tracker';

beforeEach(() => {
    stubResizeObserver();
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const FULL_EXTENT = [-Infinity, -Infinity, Infinity, Infinity];

/** What a source does when it is asked for its features: it answers at once. */
const answers: FeatureLoader<Feature> = (
    _extent,
    _resolution,
    _projection,
    success
) => {
    success?.([]);
};

/** What a source does when it is asked for its features and the server fails. */
const fails: FeatureLoader<Feature> = (
    _extent,
    _resolution,
    _projection,
    _success,
    failure
) => {
    failure?.();
};

/** What a source does when it is asked for its features and the server never answers. */
const neverAnswers: FeatureLoader<Feature> = () => {};

const create = () => {
    const map = new OLMap({
        view: new View({ projection: 'EPSG:3857', center: [0, 0], zoom: 2 }),
    });
    const tracker = new LayerStateTracker(map);
    const seen: Array<[string, unknown]> = [];
    for (const name of ['busy', 'idle', 'layerLoadSuccess', 'layerLoadError']) {
        tracker.on(name, (payload) => seen.push([name, payload]));
    }
    /** The names of the events so far, in order. */
    const names = (): string[] => seen.map(([name]) => name);
    return { map, tracker, seen, names };
};

const vectorLayer = (source = new VectorSource()): VectorLayer<VectorSource> =>
    new VectorLayer({ source });

/** The layer an event is about. */
const layerOf = ([, payload]: [string, unknown]): unknown =>
    (payload as { layer: unknown }).layer;

/** Lets the timers of a zero delay run: what makes the map idle. */
const tick = (): void => {
    vi.advanceTimersByTime(1);
};

describe('LayerStateTracker', () => {
    describe('track()', () => {
        it('tells a layer loaded when its source finishes a load', () => {
            const { tracker, seen, names } = create();
            const layer = vectorLayer();
            tracker.track(layer);

            layer.getSource()!.dispatchEvent('featuresloadstart');
            layer.getSource()!.dispatchEvent('featuresloadend');

            expect(names()).toEqual(['busy', 'layerLoadSuccess']);
            expect(layerOf(seen[1])).toBe(layer);
        });

        it('tells a layer failed when its source fails', () => {
            const { tracker, seen, names } = create();
            const layer = vectorLayer();
            tracker.track(layer);

            layer.getSource()!.dispatchEvent('featuresloadstart');
            layer.getSource()!.dispatchEvent('featuresloaderror');

            expect(names()).toEqual(['busy', 'layerLoadError']);
            expect(layerOf(seen[1])).toBe(layer);
        });

        it('follows the loads of tiles and of images as it follows those of features', () => {
            const { tracker, names } = create();
            const tiles = new TileLayer({
                source: new XYZ({ url: 'https://example.test/{z}/{x}/{y}' }),
            });
            tracker.track(tiles);

            tiles.getSource()!.dispatchEvent('tileloadstart');
            tiles.getSource()!.dispatchEvent('tileloadend');
            tiles.getSource()!.dispatchEvent('tileloadstart');
            tiles.getSource()!.dispatchEvent('tileloaderror');

            expect(names()).toEqual([
                'busy',
                'layerLoadSuccess',
                'layerLoadError',
            ]);
        });

        it('gives the source the time it has to load, 60 seconds unless it is told another', () => {
            const { tracker } = create();
            const first = vectorLayer();
            const second = vectorLayer();

            tracker.track(first);
            tracker.track(second, 1500);

            expect(first.getSource()!.get('loadTimeoutMs')).toBe(60000);
            expect(second.getSource()!.get('loadTimeoutMs')).toBe(1500);
        });

        it('does not follow a layer twice', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();

            tracker.track(layer);
            tracker.track(layer);
            layer.getSource()!.dispatchEvent('featuresloadstart');
            layer.getSource()!.dispatchEvent('featuresloadend');

            expect(names()).toEqual(['busy', 'layerLoadSuccess']);
        });

        it('has nothing to follow in a layer with no source', () => {
            const { tracker } = create();

            expect(() => tracker.track(new VectorLayer())).not.toThrow();
        });
    });

    describe('busy and idle', () => {
        it('is busy once while loads are pending, and idle after the last one ends', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer);
            const source = layer.getSource()!;

            source.dispatchEvent('featuresloadstart');
            source.dispatchEvent('featuresloadstart');
            source.dispatchEvent('featuresloadend');
            tick();
            expect(names()).toEqual(['busy', 'layerLoadSuccess']);

            source.dispatchEvent('featuresloadend');
            tick();
            expect(names()).toEqual([
                'busy',
                'layerLoadSuccess',
                'layerLoadSuccess',
                'idle',
            ]);
        });

        it('is idle only after the map has been busy', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer);

            layer.getSource()!.dispatchEvent('featuresloadend');
            tick();

            expect(names()).toEqual(['layerLoadSuccess']);
        });

        it('says what it is: a description and no details', () => {
            const { tracker, seen } = create();
            const layer = vectorLayer();
            tracker.track(layer);

            layer.getSource()!.dispatchEvent('featuresloadstart');
            layer.getSource()!.dispatchEvent('featuresloadend');
            tick();

            expect(seen[0]).toEqual([
                'busy',
                { description: 'Map is busy', details: null },
            ]);
            expect(seen.at(-1)).toEqual([
                'idle',
                { description: 'Map is idle', details: null },
            ]);
        });
    });

    describe('a load that never ends', () => {
        it('is given up after the time of the source, and the layer is told failed', () => {
            const { tracker, seen, names } = create();
            const layer = vectorLayer();
            tracker.track(layer, 1000);
            const abortLoad = vi.fn();
            layer.getSource()!.set('abortLoad', abortLoad);
            layer.getSource()!.dispatchEvent('featuresloadstart');

            vi.advanceTimersByTime(999);
            expect(names()).toEqual(['busy']);

            vi.advanceTimersByTime(1);
            expect(names()).toEqual(['busy', 'layerLoadError']);
            expect(layerOf(seen[1])).toBe(layer);
            expect((seen[1][1] as { error: Error }).error.message).toBe(
                'Layer failed to load'
            );
            expect(abortLoad).toHaveBeenCalledTimes(1);

            tick();
            expect(names()).toEqual(['busy', 'layerLoadError', 'idle']);
        });

        it('has the loads that start while another is in flight share its time', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer, 1000);
            const source = layer.getSource()!;

            source.dispatchEvent('featuresloadstart');
            vi.advanceTimersByTime(600);
            source.dispatchEvent('featuresloadstart');
            vi.advanceTimersByTime(400);
            tick();

            // One timer for both loads: one error, and then the map is idle.
            expect(names()).toEqual(['busy', 'layerLoadError', 'idle']);
        });

        it('is not given up if it ends in time', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer, 1000);
            const source = layer.getSource()!;

            source.dispatchEvent('featuresloadstart');
            vi.advanceTimersByTime(900);
            source.dispatchEvent('featuresloadend');
            vi.advanceTimersByTime(5000);

            expect(names()).toEqual(['busy', 'layerLoadSuccess', 'idle']);
        });
    });

    describe('when the source is cleared', () => {
        it('forgets the loads it was waiting for, and does not give them up later', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer, 1000);
            layer.getSource()!.dispatchEvent('featuresloadstart');

            layer.getSource()!.clear();
            tick();
            vi.advanceTimersByTime(5000);

            expect(names()).toEqual(['busy', 'idle']);
        });
    });

    describe('untrack()', () => {
        it('stops listening to the source', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer);

            tracker.untrack(layer);
            layer.getSource()!.dispatchEvent('featuresloadstart');
            layer.getSource()!.dispatchEvent('featuresloadend');

            expect(names()).toEqual([]);
        });

        it('drops the loads the layer had pending: the map is idle', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer, 1000);
            layer.getSource()!.dispatchEvent('featuresloadstart');

            tracker.untrack(layer);
            tick();
            vi.advanceTimersByTime(5000);

            expect(names()).toEqual(['busy', 'idle']);
        });

        it('is fine with a layer that was not tracked', () => {
            const { tracker } = create();

            expect(() => tracker.untrack(vectorLayer())).not.toThrow();
        });
    });

    describe('dispose()', () => {
        it('stops listening to every layer and gives up no load', () => {
            const { tracker, names } = create();
            const layer = vectorLayer();
            tracker.track(layer, 1000);
            layer.getSource()!.dispatchEvent('featuresloadstart');

            tracker.dispose();
            layer.getSource()!.dispatchEvent('featuresloadstart');
            vi.advanceTimersByTime(5000);

            expect(names()).toEqual(['busy']);
        });
    });

    describe('loadLayer()', () => {
        it('resolves at once for a layer that is not a vector layer', async () => {
            const { tracker } = create();
            const tiles = new TileLayer({
                source: new XYZ({ url: 'https://example.test/{z}/{x}/{y}' }),
            });

            await expect(tracker.loadLayer(tiles)).resolves.toBeUndefined();
        });

        it('asks the source for all its features, and resolves when it has them', async () => {
            const { tracker, map } = create();
            const source = new VectorSource({ loader: answers });
            const loadFeatures = vi.spyOn(source, 'loadFeatures');

            await expect(
                tracker.loadLayer(vectorLayer(source))
            ).resolves.toBeUndefined();

            expect(loadFeatures).toHaveBeenCalledTimes(1);
            expect(loadFeatures).toHaveBeenCalledWith(
                FULL_EXTENT,
                1,
                map.getView().getProjection()
            );
        });

        it('rejects when the source fails to load', async () => {
            const { tracker } = create();
            const layer = vectorLayer(new VectorSource({ loader: fails }));

            await expect(tracker.loadLayer(layer)).rejects.toThrow(
                'Layer failed to load'
            );
        });

        it('has the callers of a layer that is loading share the load', () => {
            const { tracker } = create();
            const layer = vectorLayer(new VectorSource({ loader: answers }));

            const first = tracker.loadLayer(layer);
            const second = tracker.loadLayer(layer);

            expect(second).toBe(first);
        });

        it('gives up after 60 seconds, aborts the load and tells the layer failed', async () => {
            const { tracker, seen, names } = create();
            const source = new VectorSource({ loader: neverAnswers });
            const abortLoad = vi.fn();
            source.set('abortLoad', abortLoad);
            const layer = vectorLayer(source);

            const loading = tracker.loadLayer(layer);
            const rejected = expect(loading).rejects.toThrow(
                'Layer failed to load'
            );
            vi.advanceTimersByTime(60000);
            await rejected;

            expect(abortLoad).toHaveBeenCalledTimes(1);
            expect(names()).toContain('layerLoadError');
            const failure = seen.find(([name]) => name === 'layerLoadError');
            expect(failure && layerOf(failure)).toBe(layer);
        });

        it('does not ask a layer that is marked as loaded', async () => {
            const { tracker } = create();
            const source = new VectorSource({ loader: answers });
            const layer = vectorLayer(source);
            const loadFeatures = vi.spyOn(source, 'loadFeatures');

            tracker.markLoaded(layer);
            await tracker.loadLayer(layer);

            expect(loadFeatures).not.toHaveBeenCalled();
        });

        it('asks again for a layer that was marked as loaded and then invalidated', async () => {
            const { tracker } = create();
            const source = new VectorSource({ loader: answers });
            const layer = vectorLayer(source);
            const loadFeatures = vi.spyOn(source, 'loadFeatures');

            tracker.markLoaded(layer);
            tracker.invalidate(layer);
            await tracker.loadLayer(layer);

            expect(loadFeatures).toHaveBeenCalledTimes(1);
        });

        it('is loaded for the next time once its load ends', async () => {
            const { tracker } = create();
            const source = new VectorSource({ loader: answers });
            const layer = vectorLayer(source);
            await tracker.loadLayer(layer);
            const loadFeatures = vi.spyOn(source, 'loadFeatures');

            // The shared load is kept while the layer is loaded: nothing is asked.
            await tracker.loadLayer(layer);

            expect(loadFeatures).not.toHaveBeenCalled();
        });
    });
});
