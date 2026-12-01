// @vitest-environment jsdom
import GeoJSON from 'ol/format/GeoJSON.js';
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import TileWMS from 'ol/source/TileWMS.js';
import VectorSource from 'ol/source/Vector.js';
import XYZ from 'ol/source/XYZ.js';
import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import type { LibMap } from '@/components/mapping/map.types';
import { appConfig } from '../../examples/app/config/config';
import type {
    LayerConfig,
    TileLayerConfig,
    VectorLayerConfig,
} from '../../examples/app/config/config.types';
import { createLayer } from '../../examples/app/map/layer-factory';
import { connectMapLayers } from '../../examples/app/map/map-layers';
import { State } from '../../examples/app/state';

/**
 * A map that only remembers the layers it is given, the filters and retries it
 * is told, and keeps the handlers of its events to call them with `emit()`.
 */
type FakeMap = LibMap & {
    addLayer: Mock;
    applyLayerRendererFilter: Mock;
    resetLayerRendererFilter: Mock;
    retryLayer: Mock;
    getLayerLoadErrors: Mock;
    emit: (event: string, payload: object) => void;
};

const fakeMap = (failed: string[] = []): FakeMap => {
    const handlers = new Map<string, (payload: object) => void>();
    return {
        addLayer: vi.fn(),
        applyLayerRendererFilter: vi.fn(() => Promise.resolve()),
        resetLayerRendererFilter: vi.fn(),
        retryLayer: vi.fn(),
        getLayerLoadErrors: vi.fn(() => failed.map((layerId) => ({ layerId }))),
        on: vi.fn((event: string, handler: (payload: object) => void) => {
            handlers.set(event, handler);
            return { remove: () => handlers.delete(event) };
        }),
        emit: (event: string, payload: object) =>
            handlers.get(event)?.(payload),
    } as unknown as FakeMap;
};

/** The layers a map was given, by id. */
const addedTo = (map: { addLayer: Mock }): Map<string, TileLayer> =>
    new Map(
        map.addLayer.mock.calls.map(([layer, id]) => [
            id as string,
            layer as TileLayer,
        ])
    );

const connected = (): {
    map: FakeMap;
    state: State;
    layers: Map<string, TileLayer>;
} => {
    const map = fakeMap();
    const state = new State();
    state.initializeLayers(appConfig.layers);
    connectMapLayers(map, state);
    return { map, state, layers: addedTo(map) };
};

const xyz = (extra: Partial<TileLayerConfig> = {}): TileLayerConfig => ({
    type: 'tile',
    id: 'x',
    label: 'X',
    source: { type: 'xyz', url: 'https://example.com/{z}/{x}/{y}.png' },
    ...extra,
});

/** The layer of tiles that a config of tiles makes. */
const createTile = (config: LayerConfig): TileLayer =>
    createLayer(config) as TileLayer;

describe('createLayer', () => {
    it('makes a layer of tiles from a source of tiles by zoom, column and row', () => {
        const layer = createTile(xyz());
        const source = layer.getSource();

        expect(layer).toBeInstanceOf(TileLayer);
        expect(source).toBeInstanceOf(XYZ);
        expect((source as XYZ).getUrls()).toEqual([
            'https://example.com/{z}/{x}/{y}.png',
        ]);
    });

    it('makes a layer of tiles from a WMS, with its parameters', () => {
        const layer = createTile(
            xyz({
                source: {
                    type: 'wms',
                    url: 'https://example.com/wms',
                    params: { LAYERS: 'one,two', TRANSPARENT: true },
                },
            })
        );
        const source = layer.getSource() as TileWMS;

        expect(source).toBeInstanceOf(TileWMS);
        expect(source.getUrls()).toEqual(['https://example.com/wms']);
        expect(source.getParams()).toMatchObject({
            LAYERS: 'one,two',
            TRANSPARENT: true,
        });
    });

    it('limits the zoom of the tiles, when the config says so', () => {
        const limited = createTile(
            xyz({
                source: {
                    type: 'xyz',
                    url: 'https://example.com/{z}/{x}/{y}.png',
                    maxZoom: 8,
                },
            })
        );

        expect((limited.getSource() as XYZ).getTileGrid()?.getMaxZoom()).toBe(
            8
        );
        expect(
            (createTile(xyz()).getSource() as XYZ).getTileGrid()?.getMaxZoom()
        ).toBeGreaterThan(8);
    });

    it('gives the source its attribution', () => {
        const withIt = createTile(
            xyz({
                source: {
                    type: 'xyz',
                    url: 'https://example.com/{z}/{x}/{y}.png',
                    attributions: 'Tiles by somebody',
                },
            })
        );

        expect(withIt.getSource()?.getAttributions()).not.toBeNull();
        expect(createTile(xyz()).getSource()?.getAttributions()).toBeNull();
    });

    it('gives a WMS its attribution too', () => {
        const wms = (attributions?: string): TileLayerConfig =>
            xyz({
                source: {
                    type: 'wms',
                    url: 'https://example.com/wms',
                    params: { LAYERS: 'one' },
                    attributions,
                },
            });

        expect(
            createTile(wms('By somebody')).getSource()?.getAttributions()
        ).not.toBeNull();
        expect(createTile(wms()).getSource()?.getAttributions()).toBeNull();
    });

    it('is on unless the config says it is not, and as opaque as it says', () => {
        expect(createTile(xyz()).getVisible()).toBe(true);
        expect(createTile(xyz()).getOpacity()).toBe(1);

        const layer = createTile(xyz({ visible: false, opacity: 0.4 }));
        expect(layer.getVisible()).toBe(false);
        expect(layer.getOpacity()).toBe(0.4);
    });
});

describe('createLayer of points', () => {
    const points = (
        extra: Partial<VectorLayerConfig> = {}
    ): VectorLayerConfig => ({
        type: 'vector',
        id: 'p',
        label: 'P',
        source: { type: 'geojson', url: 'https://example.com/points.json' },
        variable: {
            id: 'mag',
            label: 'Magnitude',
            unit: 'M',
            min: 1,
            max: 5,
            colors: ['#000000', '#888888', '#ffffff'],
        },
        ...extra,
    });

    it('makes a layer of points from a GeoJSON address, with its attribution', () => {
        const layer = createLayer(
            points({
                source: {
                    type: 'geojson',
                    url: 'https://example.com/points.json',
                    attributions: 'Points by somebody',
                },
            })
        ) as VectorLayer<VectorSource>;
        const source = layer.getSource();

        expect(layer).toBeInstanceOf(VectorLayer);
        expect(source).toBeInstanceOf(VectorSource);
        expect(source?.getUrl()).toBe('https://example.com/points.json');
        expect(source?.getFormat()).toBeInstanceOf(GeoJSON);
        expect(source?.getAttributions()).not.toBeNull();
    });

    it('asks a GeoServer for the type as GeoJSON in degrees, with the version it says', () => {
        const layer = createLayer(
            points({
                source: {
                    type: 'wfs',
                    url: 'https://example.com/geoserver/ows',
                    typeName: 'public:stations',
                    version: '1.1.0',
                },
            })
        ) as VectorLayer<VectorSource>;
        const url = new URL(layer.getSource()?.getUrl() as string);

        expect(`${url.origin}${url.pathname}`).toBe(
            'https://example.com/geoserver/ows'
        );
        expect(Object.fromEntries(url.searchParams)).toEqual({
            service: 'WFS',
            version: '1.1.0',
            request: 'GetFeature',
            typeName: 'public:stations',
            outputFormat: 'application/json',
            srsName: 'EPSG:4326',
        });
    });

    it('asks for version 2.0.0 of a GeoServer unless the config says another', () => {
        const layer = createLayer(
            points({
                source: {
                    type: 'wfs',
                    url: 'https://example.com/geoserver/ows',
                    typeName: 'public:stations',
                },
            })
        ) as VectorLayer<VectorSource>;
        const url = new URL(layer.getSource()?.getUrl() as string);

        expect(url.searchParams.get('version')).toBe('2.0.0');
    });

    it('draws a point in the colour of its number, from the first colour at min to the last at max', () => {
        const layer = createLayer(points()) as VectorLayer<VectorSource>;

        expect(layer.getStyle()).toMatchObject({
            'circle-fill-color': [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'mag'], 1],
                1,
                '#000000',
                3,
                '#888888',
                5,
                '#ffffff',
            ],
        });
    });

    it('is on unless the config says it is not, and as opaque as it says', () => {
        expect(createLayer(points()).getVisible()).toBe(true);
        expect(createLayer(points()).getOpacity()).toBe(1);

        const layer = createLayer(points({ visible: false, opacity: 0.5 }));
        expect(layer.getVisible()).toBe(false);
        expect(layer.getOpacity()).toBe(0.5);
    });
});

describe('connectMapLayers', () => {
    it('puts every layer of the state on the map, by its id, and has the map watch them load', () => {
        const { map } = connected();

        expect(map.addLayer).toHaveBeenCalledTimes(appConfig.layers.length);
        expect(map.addLayer.mock.calls.map(([, id]) => id)).toEqual(
            appConfig.layers.map((layer) => layer.id)
        );
        for (const [, , options] of map.addLayer.mock.calls) {
            expect(options).toEqual({ track: true });
        }
    });

    it('makes each layer of what its config says', () => {
        const { layers } = connected();

        expect(layers.get('topographic')?.getSource()).toBeInstanceOf(XYZ);
        expect(layers.get('air-temperature')?.getSource()).toBeInstanceOf(
            TileWMS
        );
        expect(
            (layers.get('air-temperature')?.getSource() as TileWMS).getParams()
        ).toMatchObject({ LAYERS: 'HRDPS.CONTINENTAL_TT' });
        expect(layers.get('air-temperature')?.getOpacity()).toBe(0.7);
        expect(
            (layers.get('night-lights')?.getSource() as XYZ)
                .getTileGrid()
                ?.getMaxZoom()
        ).toBe(8);
    });

    it('has the layers on or off as the config says', () => {
        const { layers } = connected();

        expect(layers.get('topographic')?.getVisible()).toBe(true);
        expect(layers.get('railways')?.getVisible()).toBe(true);
        expect(layers.get('satellite')?.getVisible()).toBe(false);
        expect(layers.get('night-lights')?.getVisible()).toBe(false);
    });

    it('draws them in the order of the state: the first one on top, from 1 up, above the base map', () => {
        const { layers } = connected();

        expect(
            appConfig.layers.map((layer) => layers.get(layer.id)?.getZIndex())
        ).toEqual([5, 4, 3, 2, 1]);
    });

    it('turns a layer on or off when the state does', () => {
        const { layers, state } = connected();

        state.updateLayerVisibility({ layerId: 'satellite', visible: true });
        state.updateLayerVisibility({ layerId: 'topographic', visible: false });

        expect(layers.get('satellite')?.getVisible()).toBe(true);
        expect(layers.get('topographic')?.getVisible()).toBe(false);
        expect(layers.get('railways')?.getVisible()).toBe(true);
    });

    it('draws them in the new order when the state has one', () => {
        const { layers, state } = connected();

        state.updateLayerOrder({
            order: [
                'night-lights',
                'satellite',
                'topographic',
                'railways',
                'air-temperature',
            ],
        });

        expect(layers.get('night-lights')?.getZIndex()).toBe(5);
        expect(layers.get('satellite')?.getZIndex()).toBe(4);
        expect(layers.get('topographic')?.getZIndex()).toBe(3);
        expect(layers.get('railways')?.getZIndex()).toBe(2);
        expect(layers.get('air-temperature')?.getZIndex()).toBe(1);
    });

    it('changes only the order when the order changes, and only what is on when that changes', () => {
        const { layers, state } = connected();

        state.updateLayerOrder({
            order: [
                'railways',
                'air-temperature',
                'topographic',
                'satellite',
                'night-lights',
            ],
        });
        expect(layers.get('satellite')?.getVisible()).toBe(false);

        state.updateLayerVisibility({ layerId: 'satellite', visible: true });
        expect(layers.get('satellite')?.getZIndex()).toBe(2);
    });

    it('ignores a layer that it does not have', () => {
        const { state } = connected();
        const other = new State();
        other.initializeLayers([xyz()]);

        // Nothing is listening to this other state: it does not reach the map.
        expect(() =>
            other.updateLayerVisibility({ layerId: 'x', visible: false })
        ).not.toThrow();
        expect(state.getLayer('topographic').visible).toBe(true);
    });

    it('does not touch the base map: its layers are above it', () => {
        const { layers } = connected();

        for (const layer of layers.values()) {
            expect(layer.getZIndex()).toBeGreaterThanOrEqual(1);
        }
    });

    describe('the filters', () => {
        const range = { lower: 2, upper: 5 };

        it('has the map filter the layer that the state filters', () => {
            const { map, state } = connected();

            state.updateFilter({ layerId: 'earthquakes', filter: range });

            expect(map.applyLayerRendererFilter).toHaveBeenCalledTimes(1);
            const [params] = map.applyLayerRendererFilter.mock.calls[0];
            expect(params.layerId).toBe('earthquakes');
            expect(params.filterFn).toBeTypeOf('function');
            expect(map.resetLayerRendererFilter).not.toHaveBeenCalled();
        });

        it('filters by the number the layer is drawn by, inside the range', () => {
            const { map, state } = connected();
            state.updateFilter({ layerId: 'earthquakes', filter: range });
            const [{ filterFn }] = map.applyLayerRendererFilter.mock.calls[0];

            const feature = (mag: unknown): object => ({ get: () => mag });
            expect(filterFn(feature(2))).toBe(true);
            expect(filterFn(feature(5))).toBe(true);
            expect(filterFn(feature(1.9))).toBe(false);
            expect(filterFn(feature(5.1))).toBe(false);
            expect(filterFn(feature(null))).toBe(false);
        });

        it('has the map filter the layer again when the range changes', () => {
            const { map, state } = connected();
            state.updateFilter({ layerId: 'earthquakes', filter: range });

            state.updateFilter({
                layerId: 'earthquakes',
                filter: { lower: 3, upper: 5 },
            });

            expect(map.applyLayerRendererFilter).toHaveBeenCalledTimes(2);
        });

        it('has the map show all the features again when the state takes the filter off', () => {
            const { map, state } = connected();
            state.updateFilter({ layerId: 'earthquakes', filter: range });

            state.updateFilter({ layerId: 'earthquakes', filter: null });

            expect(map.resetLayerRendererFilter).toHaveBeenCalledWith(
                'earthquakes'
            );
            expect(map.applyLayerRendererFilter).toHaveBeenCalledTimes(1);
        });

        it('does nothing for a layer that has no points to filter', () => {
            const { map, state } = connected();

            state.updateFilter({ layerId: 'topographic', filter: range });

            expect(map.applyLayerRendererFilter).not.toHaveBeenCalled();
        });

        it('says nothing more of a layer that cannot load: it is one of the layers that failed', async () => {
            const { map, state } = connected();
            map.applyLayerRendererFilter.mockRejectedValue(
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
            const { map, state } = connected();

            map.emit('layerLoadErrorsChanged', {
                errors: [{ layerId: 'railways' }, { layerId: 'satellite' }],
            });

            expect(state.getFailedLayers()).toEqual(['railways', 'satellite']);
        });

        it('are told again when one loads: the ones that still fail stay, and the one that loads goes', () => {
            const { map, state } = connected();
            map.emit('layerLoadErrorsChanged', {
                errors: [{ layerId: 'railways' }, { layerId: 'satellite' }],
            });

            map.emit('layerLoadErrorsChanged', {
                errors: [{ layerId: 'satellite' }],
            });

            expect(state.getFailedLayers()).toEqual(['satellite']);
        });

        it('are in the state when no layer fails any more', () => {
            const { map, state } = connected();
            map.emit('layerLoadErrorsChanged', {
                errors: [{ layerId: 'railways' }],
            });

            map.emit('layerLoadErrorsChanged', { errors: [] });

            expect(state.getFailedLayers()).toEqual([]);
        });

        it('dispatch layerFailedChanged once for each layer that changes', () => {
            const { map, state } = connected();
            const heard = vi.fn();
            state.on('layerFailedChanged', heard);

            map.emit('layerLoadErrorsChanged', {
                errors: [{ layerId: 'railways' }],
            });
            map.emit('layerLoadErrorsChanged', {
                errors: [{ layerId: 'railways' }],
            });

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                layerId: 'railways',
                failed: true,
            });
        });

        it('are in the state from the start, if the map had them already', () => {
            const map = fakeMap(['railways']);
            const state = new State();
            state.initializeLayers(appConfig.layers);

            connectMapLayers(map, state);

            expect(state.getFailedLayers()).toEqual(['railways']);
        });

        it('are listened to from the map', () => {
            const { map } = connected();

            expect(map.on).toHaveBeenCalledWith(
                'layerLoadErrorsChanged',
                expect.any(Function)
            );
        });
    });

    describe('the layers that are asked to be retried', () => {
        it('are loaded again by the map', () => {
            const { map, state } = connected();

            state.retryLayer('railways');

            expect(map.retryLayer).toHaveBeenCalledTimes(1);
            expect(map.retryLayer).toHaveBeenCalledWith('railways');
        });

        it('are retried every time they are asked', () => {
            const { map, state } = connected();

            state.retryLayer('railways');
            state.retryLayer('railways');

            expect(map.retryLayer).toHaveBeenCalledTimes(2);
        });
    });
});
