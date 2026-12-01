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

/** The elements the toolbars hold, by name. Each one is used once. */
const createToolbarWidgets = (map: LibMap) => ({
    home: createHome(map),
    search: createSearch(),
    toc: new LayersToc(),
    filter: new LayersFilter(),
    legend: new LayersLegend(),
});

export { createToolbarWidgets };
