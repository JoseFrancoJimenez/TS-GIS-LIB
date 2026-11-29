import type { LibMap } from '@/components/mapping/map.types';
import type { ToolChangeDetail, Toolbox } from '@/ui/toolbox';
import type { TypeaheadValueChangeDetail } from '@/ui/typeahead';
import { LocationSearch } from '@/widgets/locationSearch';
import type { GeoName } from '@/widgets/locationSearch';

/** The id of the tool that holds the search in its toolbar. */
const SEARCH_TOOL = 'search';

/** The search of places, as wide as the panel it is shown in. */
const createSearch = (): LocationSearch => {
    const search = new LocationSearch();
    search.classList.add('location-search');
    return search;
};

/**
 * Connects the search to the map and to the panel it is in, which it does not
 * know: a place that is picked moves the map there, clears the text and closes
 * the panel, and the field gets the focus when the panel is opened.
 */
const connectSearch = (
    search: ReturnType<typeof createSearch>,
    map: LibMap,
    toolbox: Toolbox
): void => {
    search.addEventListener('valuechange', (event) => {
        const { value } = (
            event as CustomEvent<TypeaheadValueChangeDetail<GeoName>>
        ).detail;
        map.zoomTo(value.longitude, value.latitude);
        search.query = '';
        toolbox.active = null;
    });

    toolbox.addEventListener('toolchange', (event) => {
        const { active } = (event as CustomEvent<ToolChangeDetail>).detail;
        if (active === SEARCH_TOOL) search.focus();
    });
};

export { SEARCH_TOOL, createSearch, connectSearch };
