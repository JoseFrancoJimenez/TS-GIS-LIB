// @vitest-environment jsdom
import GeoJSON from 'ol/format/GeoJSON.js';
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import TileWMS from 'ol/source/TileWMS.js';
import VectorSource from 'ol/source/Vector.js';
import XYZ from 'ol/source/XYZ.js';
import { describe, expect, it } from 'vitest';
import type {
    LayerConfig,
    TileLayerConfig,
    VectorLayerConfig,
} from '../../examples/app/config/config.types';
import { createLayer } from '../../examples/app/map/layer-factory';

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
