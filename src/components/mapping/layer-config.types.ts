/** Shared configuration fields supported by every application layer. */
interface BaseLayerConfig {
    id: string;
    label: string;
    source: Record<string, unknown>;
    visible?: boolean;
    opacity?: number;
    legend?: Partial<Legend>;
}

/** One swatch or symbol entry shown in a layer legend. */
interface LegendItem {
    label: string;
    /** The colour of the swatch, when there is no `symbol`. */
    color?: string;
    /** The address of a small image (a URL or a `data:` one), as a service gives it for each item. */
    symbol?: string;
}

/** Legend content shown for a layer or variable. */
interface Legend {
    icon?: string;
    label: string;
    subLabel: string;
    items: LegendItem[];
    /** The address of a picture of the whole legend, as a service draws it: under the `items`, or instead of them. */
    image?: string;
}

/** Configuration for a vector layer and its variable-driven styling. */
interface VectorLayerConfig extends BaseLayerConfig {
    type: 'vector';
    displayField?: string;
    fields: FieldConfig[];
    default_variable?: string;
    variables?: VariableConfig[];
    filter: boolean;
}

/** Display metadata for a field that can be surfaced in the UI. */
interface FieldConfig {
    id: string;
    label: string;
}

/** Variable-specific renderer and legend metadata for vector layers. */
interface VariableConfig {
    id: string;
    renderer: unknown[];
    legend?: Partial<Legend>;
    filter?: {
        min: number;
        max: number;
        colors: string[];
    };
}

export type {
    BaseLayerConfig,
    LegendItem,
    Legend,
    VectorLayerConfig,
    FieldConfig,
    VariableConfig,
};
