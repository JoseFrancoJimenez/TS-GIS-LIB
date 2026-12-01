import type { BaseLayerConfig } from '@/components/mapping/layerConfig.types';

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
interface TileLayerConfig extends BaseLayerConfig {
    type: 'tile';
    source: TileSourceConfig;
}

/** A GeoServer (WFS) that is asked for the features of a type, as GeoJSON. */
type WfsSourceConfig = {
    type: 'wfs';
    /** The address of the service, without the query. */
    url: string;
    /** The type of features to ask for, such as `workspace:name`. */
    typeName: string;
    /** `2.0.0` by default. */
    version?: string;
    attributions?: string;
};

/** A GeoJSON file, or a service that answers with GeoJSON at an address. */
type GeoJsonSourceConfig = {
    type: 'geojson';
    url: string;
    attributions?: string;
};

type VectorSourceConfig = WfsSourceConfig | GeoJsonSourceConfig;

/**
 * What a layer of points is drawn by, and filtered by: a number that each
 * feature has. A point is drawn in the colour of its number, from the colour of
 * `min` to the colour of `max`, with the others evenly between.
 */
interface VariableConfig {
    /** The property of the features that has the number. */
    id: string;
    label: string;
    /** What the number is measured in. It goes after the labels of the filter. */
    unit: string;
    min: number;
    max: number;
    /** What a step of the filter is. 1 by default. */
    step?: number;
    /** At least two. */
    colors: string[];
}

/** A layer of points, as the app uses it: its texts are in one language. */
interface VectorLayerConfig extends BaseLayerConfig {
    type: 'vector';
    source: VectorSourceConfig;
    variable: VariableConfig;
}

/** A layer of the app. */
type LayerConfig = TileLayerConfig | VectorLayerConfig;

/** The same layer as it is written in its json: its texts are in every language. */
type RawLayerConfig =
    | (Omit<TileLayerConfig, 'label'> & { label: LocalizedText })
    | (Omit<VectorLayerConfig, 'label'> & { label: LocalizedText });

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
    TileLayerConfig,
    WfsSourceConfig,
    GeoJsonSourceConfig,
    VectorSourceConfig,
    VariableConfig,
    VectorLayerConfig,
    LayerConfig,
    RawLayerConfig,
    LayerReference,
    RawGroupConfig,
    RawAppConfig,
    GroupConfig,
    AppConfig,
};
