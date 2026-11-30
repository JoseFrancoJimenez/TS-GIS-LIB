import { ClickHistory } from './click-history';
import { LayersToc } from './layers-toc';
import { createSearch } from './location-search';
import { createMapButtons } from './map-buttons';
import { createHelpContent, createLayersList } from './panel-contents';
import type { LibMap } from '@/components/mapping';

/** The table of contents of the layers, connected to the map and to the state. */
const createLayers = (map: LibMap): LayersToc => {
    const layers = new LayersToc();
    layers.connect(map);
    return layers;
};

/**
 * The elements the toolbars hold, by name. Each one is used once, so the
 * toolbars of the bottom corners have a help and a list of their own.
 */
const createToolbarWidgets = (map: LibMap, clicks: ClickHistory) => ({
    ...createMapButtons(map),
    search: createSearch(),
    help: createHelpContent(),
    clicks,
    layers: createLayers(map),
    legend: createHelpContent(),
    longLeft: createLayersList(),
    info: createHelpContent(),
    longRight: createLayersList(),
});

type ToolbarWidgets = ReturnType<typeof createToolbarWidgets>;

export { createToolbarWidgets };
export type { ToolbarWidgets };
