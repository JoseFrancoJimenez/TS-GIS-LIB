import './toolbars.css';
import { LayersFilter } from './layers-filter';
import { LayersLegend } from './layers-legend';
import { LayersToc } from './layers-toc';
import { createSearch } from './location-search';
import type { LibMap } from '@/components/mapping';
import { HomeButton } from '@/widgets/homeButton';

/** The home button is a widget of the library: it only needs the map it sends home. */
const createHome = (map: LibMap): HomeButton => {
    const home = new HomeButton();
    home.map = map;
    return home;
};

/** The table of contents of the layers, connected to the state. */
const createToc = (): LayersToc => {
    const toc = new LayersToc();
    toc.connect();
    return toc;
};

/** The filter of the layers of points, connected to the state. */
const createFilter = (): LayersFilter => {
    const filter = new LayersFilter();
    filter.connect();
    return filter;
};

/** The legend of the layers that are on, connected to the state. */
const createLegend = (): LayersLegend => {
    const legend = new LayersLegend();
    legend.connect();
    return legend;
};

/** The elements the toolbars hold, by name. Each one is used once. */
const createToolbarWidgets = (map: LibMap) => ({
    home: createHome(map),
    search: createSearch(),
    toc: createToc(),
    filter: createFilter(),
    legend: createLegend(),
});

export { createToolbarWidgets };
