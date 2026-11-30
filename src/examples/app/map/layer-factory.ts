import TileLayer from 'ol/layer/Tile.js';
import TileWMS from 'ol/source/TileWMS.js';
import XYZ from 'ol/source/XYZ.js';
import type { LayerConfig, TileSourceConfig } from '../config/config.types';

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
 * Makes the layer of tiles that a config describes, on or off as it says (on
 * unless it says it is not) and as opaque as it says. It is not on the map yet.
 */
const createLayer = (config: LayerConfig): TileLayer =>
    new TileLayer({
        source: createSource(config.source),
        visible: config.visible ?? true,
        opacity: config.opacity ?? 1,
    });

export { createLayer, createSource };
