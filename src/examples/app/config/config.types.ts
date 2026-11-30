import type { BaseLayerConfig } from '@/components/mapping/layerConfig';

type Language = 'en' | 'fr';

/** A text that is the same in every language, or one for each. */
type LocalizedText = string | Record<Language, string>;

/** Tiles from a server that is asked for them by zoom, column and row. */
type XyzSourceConfig = {
    type: 'xyz';
    /** `{z}`, `{x}` and `{y}` stand for the tile, `{a-c}` for the servers. */
    url: string;
    attributions?: string;
    maxZoom?: number;
};

/** Tiles of a WMS server, which draws the layers in `params.LAYERS`. */
type WmsSourceConfig = {
    type: 'wms';
    url: string;
    params: Record<string, string | number | boolean>;
    attributions?: string;
};

type TileSourceConfig = XyzSourceConfig | WmsSourceConfig;

/** A layer of tiles, as the app uses it: its texts are in one language. */
interface LayerConfig extends BaseLayerConfig {
    type: 'tile';
    source: TileSourceConfig;
}

/** The same layer as it is written in its json: its texts are in every language. */
interface RawLayerConfig extends Omit<LayerConfig, 'label'> {
    label: LocalizedText;
}

/** A layer of `config.json`: where its file is, and the group it is in. */
interface LayerReference {
    layerId: string;
    /** Under `config/layers`. */
    path: string;
    group: string;
}

/** A group of `config.json`, as it is written there. */
interface RawGroupConfig {
    id: string;
    label: LocalizedText;
}

/** What `config.json` has: the groups, and the layers, both from the top. */
interface RawAppConfig {
    groups: readonly RawGroupConfig[];
    layers: readonly LayerReference[];
}

/** A group of layers, with its layers loaded. */
interface GroupConfig {
    id: string;
    label: string;
    layers: LayerConfig[];
}

/** What the app uses of its configuration. */
interface AppConfig {
    /** The groups, from the top, with their layers from the top too. */
    groups: GroupConfig[];
    /**
     * All the layers, in the order of the groups: the first is on top of the
     * others when the app starts.
     */
    layers: LayerConfig[];
}

export type {
    Language,
    LocalizedText,
    XyzSourceConfig,
    WmsSourceConfig,
    TileSourceConfig,
    LayerConfig,
    RawLayerConfig,
    LayerReference,
    RawGroupConfig,
    RawAppConfig,
    GroupConfig,
    AppConfig,
};
