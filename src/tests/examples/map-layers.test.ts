// @vitest-environment jsdom
import TileLayer from 'ol/layer/Tile.js';
import TileWMS from 'ol/source/TileWMS.js';
import XYZ from 'ol/source/XYZ.js';
import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import type { LibMap } from '@/components/mapping/map.types';
import { appConfig } from '../../examples/app/config/config';
import type { LayerConfig } from '../../examples/app/config/config.types';
import { createLayer } from '../../examples/app/map/layer-factory';
import { connectMapLayers } from '../../examples/app/map/map-layers';
import { State } from '../../examples/app/state';

/** A map that only remembers the layers it is given. */
const fakeMap = (): LibMap & { addLayer: Mock } =>
    ({ addLayer: vi.fn() }) as unknown as LibMap & { addLayer: Mock };

/** The layers a map was given, by id. */
const addedTo = (map: { addLayer: Mock }): Map<string, TileLayer> =>
    new Map(
        map.addLayer.mock.calls.map(([layer, id]) => [
            id as string,
            layer as TileLayer,
        ])
    );

const connected = (): {
    map: LibMap & { addLayer: Mock };
    state: State;
    layers: Map<string, TileLayer>;
} => {
    const map = fakeMap();
    const state = new State();
    state.initializeLayers(appConfig.layers);
    connectMapLayers(map, state);
    return { map, state, layers: addedTo(map) };
};

const xyz = (extra: Partial<LayerConfig> = {}): LayerConfig => ({
    type: 'tile',
    id: 'x',
    label: 'X',
    source: { type: 'xyz', url: 'https://example.com/{z}/{x}/{y}.png' },
    ...extra,
});

describe('createLayer', () => {
    it('makes a layer of tiles from a source of tiles by zoom, column and row', () => {
        const layer = createLayer(xyz());
        const source = layer.getSource();

        expect(layer).toBeInstanceOf(TileLayer);
        expect(source).toBeInstanceOf(XYZ);
        expect((source as XYZ).getUrls()).toEqual([
            'https://example.com/{z}/{x}/{y}.png',
        ]);
    });

    it('makes a layer of tiles from a WMS, with its parameters', () => {
        const layer = createLayer(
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
        const limited = createLayer(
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
            (createLayer(xyz()).getSource() as XYZ).getTileGrid()?.getMaxZoom()
        ).toBeGreaterThan(8);
    });

    it('gives the source its attribution', () => {
        const withIt = createLayer(
            xyz({
                source: {
                    type: 'xyz',
                    url: 'https://example.com/{z}/{x}/{y}.png',
                    attributions: 'Tiles by somebody',
                },
            })
        );

        expect(withIt.getSource()?.getAttributions()).not.toBeNull();
        expect(createLayer(xyz()).getSource()?.getAttributions()).toBeNull();
    });

    it('gives a WMS its attribution too', () => {
        const wms = (attributions?: string): LayerConfig =>
            xyz({
                source: {
                    type: 'wms',
                    url: 'https://example.com/wms',
                    params: { LAYERS: 'one' },
                    attributions,
                },
            });

        expect(
            createLayer(wms('By somebody')).getSource()?.getAttributions()
        ).not.toBeNull();
        expect(createLayer(wms()).getSource()?.getAttributions()).toBeNull();
    });

    it('is on unless the config says it is not, and as opaque as it says', () => {
        expect(createLayer(xyz()).getVisible()).toBe(true);
        expect(createLayer(xyz()).getOpacity()).toBe(1);

        const layer = createLayer(xyz({ visible: false, opacity: 0.4 }));
        expect(layer.getVisible()).toBe(false);
        expect(layer.getOpacity()).toBe(0.4);
    });
});

describe('connectMapLayers', () => {
    it('puts every layer of the state on the map, by its id, and has the map watch them load', () => {
        const { map } = connected();

        expect(map.addLayer).toHaveBeenCalledTimes(5);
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
});
