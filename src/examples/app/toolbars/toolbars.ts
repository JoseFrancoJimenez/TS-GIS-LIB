import './toolbars.css';
import { LayersFilter, LayersLegend, LayersToc } from '../ui';
import type { LibMap } from '@/components/mapping';
import { HomeButton } from '@/widgets/homeButton';
import { LocationSearch } from '@/widgets/locationSearch';

/**
 * The elements the toolbars hold, by name. Each one is used once. The home
 * button and the search are widgets of the library that act on the map, so they
 * are given the map; the rest follow the state of the app themselves.
 */
const createToolbarWidgets = (map: LibMap) => {
    const search = new LocationSearch().configure({ map });
    // As wide as the panel it is shown in (`toolbars.css`).
    search.classList.add('location-search');

    return {
        home: new HomeButton().configure({ map }),
        search,
        toc: new LayersToc(),
        filter: new LayersFilter(),
        legend: new LayersLegend(),
    };
};

export { createToolbarWidgets };
