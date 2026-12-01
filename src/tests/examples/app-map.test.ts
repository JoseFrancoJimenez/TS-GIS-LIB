// @vitest-environment jsdom
import TileLayer from 'ol/layer/Tile.js';
import TileWMS from 'ol/source/TileWMS.js';
import VectorLayer from 'ol/layer/Vector.js';
import VectorSource from 'ol/source/Vector.js';
import XYZ from 'ol/source/XYZ.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from '../mapping/stub-resize-observer';
import { appConfig } from '../../examples/app/config/config';
import { AppMap } from '../../examples/app/map/app-map';
import { AppState, State } from '../../examples/app/state';
import type { MapConfig } from '@/components/mapping';

beforeEach(stubResizeObserver);

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const CONFIG: MapConfig = { center: [-96.8, 71.4], zoom: 3 };

/** A map that can say what the map engine says: the layers that did not load. */
class ProbeMap extends AppMap {
    /** The map says that the layers that fail now are these. */
    loadErrors(...layerIds: string[]): void {
        this.emit('layerLoadErrorsChanged', {
            errors: layerIds.map((layerId) => ({ layerId })),
        });
    }
}

const freshState = (): State => {
    const state = new State();
    state.initializeLayers(appConfig.layers);
    return state;
};

/** The map of the app, on a state of its own that has the layers of the config. */
const create = () => {
    const state = freshState();
    const map = new ProbeMap(CONFIG, state);
    return { map, state };
};

const ids = appConfig.layers.map(({ id }) => id);

describe('AppMap', () => {
    describe('the layers it draws', () => {
        it('puts every layer of the state on the map, by its id', () => {
            const { map } = create();

            for (const id of ids) {
                expect(map.getLayer(id)).toBeDefined();
            }
            expect(() => map.getLayer('nothing')).toThrow();
        });

        it('makes each layer of what its config says', () => {
            const { map } = create();

            expect(map.getLayer('topographic')).toBeInstanceOf(TileLayer);
            expect(map.getLayer('topographic').getSource()).toBeInstanceOf(XYZ);
            expect(map.getLayer('air-temperature').getSource()).toBeInstanceOf(
                TileWMS
            );
            expect(map.getLayer('air-temperature').getOpacity()).toBe(0.7);
            expect(map.getLayer('earthquakes')).toBeInstanceOf(VectorLayer);
            expect(map.getLayer('earthquakes').getSource()).toBeInstanceOf(
                VectorSource
            );
        });

        it('has the layers on or off as the config says', () => {
            const { map } = create();

            expect(map.getLayer('topographic').getVisible()).toBe(true);
            expect(map.getLayer('railways').getVisible()).toBe(true);
            expect(map.getLayer('satellite').getVisible()).toBe(false);
            expect(map.getLayer('night-lights').getVisible()).toBe(false);
        });

        it('draws them in the order of the state: the first one on top, from 1 up', () => {
            const { map } = create();

            expect(ids.map((id) => map.getLayer(id).getZIndex())).toEqual(
                ids.map((_, index) => ids.length - index)
            );
        });

        it('has the state it is given, and the state of the app if it is given none', () => {
            AppState.initializeLayers(appConfig.layers);

            const map = new AppMap(CONFIG);

            expect(map.getLayer('railways')).toBeDefined();
            AppState.initializeLayers([]);
        });
    });

    describe('when the state turns a layer on or off', () => {
        it('shows or hides it, and only that layer', () => {
            const { map, state } = create();

            state.updateLayerVisibility({
                layerId: 'satellite',
                visible: true,
            });
            state.updateLayerVisibility({
                layerId: 'topographic',
                visible: false,
            });

            expect(map.getLayer('satellite').getVisible()).toBe(true);
            expect(map.getLayer('topographic').getVisible()).toBe(false);
            expect(map.getLayer('railways').getVisible()).toBe(true);
        });

        it('does not hear another state', () => {
            const { map } = create();
            const other = freshState();

            other.updateLayerVisibility({
                layerId: 'railways',
                visible: false,
            });

            expect(map.getLayer('railways').getVisible()).toBe(true);
        });
    });

    describe('when the state filters a layer', () => {
        const range = { lower: 2, upper: 5 };

        it('has the layer filtered, by the number it is drawn by, inside the range', () => {
            const { map, state } = create();
            const apply = vi
                .spyOn(map, 'applyLayerRendererFilter')
                .mockResolvedValue();

            state.updateFilter({ layerId: 'earthquakes', filter: range });

            expect(apply).toHaveBeenCalledTimes(1);
            const [{ layerId, filterFn }] = apply.mock.calls[0];
            expect(layerId).toBe('earthquakes');
            const feature = (mag: unknown): object => ({ get: () => mag });
            expect(filterFn!(feature(2))).toBe(true);
            expect(filterFn!(feature(5))).toBe(true);
            expect(filterFn!(feature(1.9))).toBe(false);
            expect(filterFn!(feature(5.1))).toBe(false);
            expect(filterFn!(feature(null))).toBe(false);
        });

        it('filters the layer again when the range changes', () => {
            const { map, state } = create();
            const apply = vi
                .spyOn(map, 'applyLayerRendererFilter')
                .mockResolvedValue();
            state.updateFilter({ layerId: 'earthquakes', filter: range });

            state.updateFilter({
                layerId: 'earthquakes',
                filter: { lower: 3, upper: 5 },
            });

            expect(apply).toHaveBeenCalledTimes(2);
        });

        it('shows all its points again when the state takes the filter off', () => {
            const { map, state } = create();
            vi.spyOn(map, 'applyLayerRendererFilter').mockResolvedValue();
            const reset = vi.spyOn(map, 'resetLayerRendererFilter');
            state.updateFilter({ layerId: 'earthquakes', filter: range });

            state.updateFilter({ layerId: 'earthquakes', filter: null });

            expect(reset).toHaveBeenCalledWith('earthquakes');
        });

        it('does nothing for a layer that has no points to filter', () => {
            const { map, state } = create();
            const apply = vi.spyOn(map, 'applyLayerRendererFilter');

            state.updateFilter({ layerId: 'topographic', filter: range });

            expect(apply).not.toHaveBeenCalled();
        });

        it('says nothing more of a layer that cannot load: it is one of the layers that failed', async () => {
            const { map, state } = create();
            vi.spyOn(map, 'applyLayerRendererFilter').mockRejectedValue(
                new Error('Layer failed to load')
            );
            const unhandled = vi.fn();
            process.on('unhandledRejection', unhandled);

            state.updateFilter({ layerId: 'earthquakes', filter: range });
            await new Promise((resolve) => setTimeout(resolve));

            process.off('unhandledRejection', unhandled);
            expect(unhandled).not.toHaveBeenCalled();
        });
    });

    describe('the layers that the map cannot load', () => {
        it('are told to the state, which has the layers that failed and no others', () => {
            const { map, state } = create();

            map.loadErrors('railways', 'satellite');

            expect(state.getFailedLayers()).toEqual(['railways', 'satellite']);
        });

        it('are told again when one loads: the ones that still fail stay, and the one that loads goes', () => {
            const { map, state } = create();
            map.loadErrors('railways', 'satellite');

            map.loadErrors('satellite');

            expect(state.getFailedLayers()).toEqual(['satellite']);
        });

        it('are none in the state when no layer fails any more', () => {
            const { map, state } = create();
            map.loadErrors('railways');

            map.loadErrors();

            expect(state.getFailedLayers()).toEqual([]);
        });

        it('dispatch layerFailedChanged once for each layer that changes', () => {
            const { map, state } = create();
            const heard = vi.fn();
            state.on('layerFailedChanged', heard);

            map.loadErrors('railways');
            map.loadErrors('railways');

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                layerId: 'railways',
                failed: true,
            });
        });
    });

    describe('when the state asks for a layer to be retried', () => {
        it('loads it again', () => {
            const { map, state } = create();
            const retry = vi.spyOn(map, 'retryLayer');

            state.retryLayer('railways');

            expect(retry).toHaveBeenCalledTimes(1);
            expect(retry).toHaveBeenCalledWith('railways');
        });

        it('loads it again every time it is asked', () => {
            const { map, state } = create();
            const retry = vi.spyOn(map, 'retryLayer');

            state.retryLayer('railways');
            state.retryLayer('railways');

            expect(retry).toHaveBeenCalledTimes(2);
        });
    });

    describe('destroy()', () => {
        it('stops listening to the state: a layer that is turned on or off does not change', () => {
            const { map, state } = create();
            const before = map.getLayer('satellite').getVisible();

            map.destroy();
            state.updateLayerVisibility({
                layerId: 'satellite',
                visible: !before,
            });

            expect(map.getLayer('satellite').getVisible()).toBe(before);
        });

        it('stops loading a layer again when the state asks for it', () => {
            const { map, state } = create();
            const retry = vi.spyOn(map, 'retryLayer');

            map.destroy();
            state.retryLayer('railways');

            expect(retry).not.toHaveBeenCalled();
        });

        it('does not touch the state with the layers that could not load', () => {
            const { map, state } = create();
            const heard = vi.fn();
            state.on('layerFailedChanged', heard);

            map.destroy();
            map.loadErrors('railways');

            expect(heard).not.toHaveBeenCalled();
        });
    });
});
