import rawConfig from './config.json';
import type {
    AppConfig,
    GroupConfig,
    Language,
    LayerConfig,
    LocalizedText,
    RawAppConfig,
    RawLayerConfig,
} from './config.types';

/** The language of the texts of the config: they are written in each one. */
const LANGUAGE: Language = 'en';

/** Where the config of every layer is, one file for each. */
const LAYER_FILES = import.meta.glob<RawLayerConfig>('./layers/*/*.json', {
    eager: true,
    import: 'default',
});

/** The text in a language: a text that is the same in all of them is as it is. */
const localize = (
    text: LocalizedText,
    language: Language = LANGUAGE
): string => (typeof text === 'string' ? text : text[language]);

/** The config of a layer for the app: its label in one language. */
const localizeLayer = (layer: RawLayerConfig): LayerConfig => ({
    ...layer,
    label: localize(layer.label),
});

/**
 * Reads `config.json`: the groups, and for each layer the file it is in and the
 * group it goes in. A layer that is not found or has no group is skipped, with
 * a warning. The layers of a group are in the order they are listed in, and the
 * groups are in the order they are listed in.
 */
const loadConfig = (
    config: RawAppConfig,
    files: Record<string, RawLayerConfig> = LAYER_FILES
): AppConfig => {
    const groups: GroupConfig[] = config.groups.map((group) => ({
        id: group.id,
        label: localize(group.label),
        layers: [],
    }));

    for (const { layerId, path, group: groupId } of config.layers) {
        const file = files[`./layers/${path}`];
        const group = groups.find((each) => each.id === groupId);

        if (!file || !group) {
            console.warn(
                file
                    ? `Layer "${layerId}" is in the group "${groupId}", which is not in the config.`
                    : `Layer config "${layerId}" could not be found at "${path}".`
            );
            continue;
        }
        group.layers.push(localizeLayer(file));
    }

    const loaded = groups.filter((group) => group.layers.length > 0);
    return { groups: loaded, layers: loaded.flatMap((group) => group.layers) };
};

/** The configuration of the example: the groups and the layers of the map. */
const appConfig: AppConfig = loadConfig(rawConfig as RawAppConfig);

export { appConfig, loadConfig, localize, LANGUAGE };
