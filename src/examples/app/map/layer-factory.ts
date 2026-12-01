import GeoJSON from 'ol/format/GeoJSON.js';
import type BaseLayer from 'ol/layer/Base.js';
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import type { FlatStyle } from 'ol/style/flat.js';
import TileWMS from 'ol/source/TileWMS.js';
import VectorSource from 'ol/source/Vector.js';
import XYZ from 'ol/source/XYZ.js';
import type {
    LayerConfig,
    TileLayerConfig,
    TileSourceConfig,
    VariableConfig,
    VectorLayerConfig,
    VectorSourceConfig,
} from '../config';

/** The source of tiles that a config describes. */
const createSource = (source: TileSourceConfig): XYZ | TileWMS => {
    if (source.type === 'wms') {
        return new TileWMS({
            url: source.url,
            params: source.params,
            attributions: source.attributions,
        });
    }

    return new XYZ({
        url: source.url,
        attributions: source.attributions,
        maxZoom: source.maxZoom,
    });
};

/**
 * The address of a WFS that gives the features of a type as GeoJSON, in
 * degrees: the source puts them where the map is.
 */
const wfsUrl = ({
    url,
    typeName,
    version = '2.0.0',
}: {
    url: string;
    typeName: string;
    version?: string;
}): string => {
    const query = new URLSearchParams({
        service: 'WFS',
        version,
        request: 'GetFeature',
        typeName,
        outputFormat: 'application/json',
        srsName: 'EPSG:4326',
    });
    return `${url}?${query}`;
};

/** The source of features that a config describes. It loads all of them at once. */
const createVectorSource = (source: VectorSourceConfig): VectorSource =>
    new VectorSource({
        url: source.type === 'wfs' ? wfsUrl(source) : source.url,
        format: new GeoJSON(),
        attributions: source.attributions,
    });

/**
 * How a point is drawn: a circle in the colour of its number, which goes from
 * the first colour at `min` to the last at `max`. A point with no number is
 * drawn as if it had `min`.
 */
const createStyle = ({ id, min, max, colors }: VariableConfig): FlatStyle => {
    const stops = colors.flatMap((color, index) => [
        min + (index * (max - min)) / (colors.length - 1),
        color,
    ]);

    return {
        'circle-radius': 5,
        'circle-fill-color': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', id], min],
            ...stops,
        ],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1,
    };
};

const createTileLayer = (config: TileLayerConfig): TileLayer =>
    new TileLayer({
        source: createSource(config.source),
        visible: config.visible ?? true,
        opacity: config.opacity ?? 1,
    });

const createVectorLayer = (config: VectorLayerConfig): VectorLayer =>
    new VectorLayer({
        source: createVectorSource(config.source),
        style: createStyle(config.variable),
        visible: config.visible ?? true,
        opacity: config.opacity ?? 1,
    });

/**
 * Makes the layer that a config describes: tiles, or points drawn by a number
 * they have. It is on unless the config says it is not, and as opaque as it
 * says. It is not on the map yet.
 */
const createLayer = (config: LayerConfig): BaseLayer =>
    config.type === 'vector'
        ? createVectorLayer(config)
        : createTileLayer(config);

export { createLayer, createSource, createVectorSource, createStyle };
