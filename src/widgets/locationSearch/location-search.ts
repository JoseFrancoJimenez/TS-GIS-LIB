import { GEONAMES_EN } from './geonames.constants';
import { createGeoNamesSource, formatGeoName } from './geonames';
import type { GeoName, GeoNamesService } from './geonames.types';
import { DEFAULTS } from './location-search.constants';
import { Typeahead } from '@/ui/typeahead';

/**
 * A search for places: a typeahead that looks the text up in a geographical
 * names service, with the name, the location and the province of each place in
 * the list. It is a `Typeahead<GeoName>` as any other, so the texts (`label`,
 * `placeholder`, `emptyText`, `loadingText`, `errorText`) are its properties,
 * and the page that sets them is the one that translates them.
 *
 * It does not know what is done with the place that was picked, nor where it
 * is: it tells it in `valuechange`, and whoever composes it moves the map,
 * clears the text, closes the panel it is in...
 *
 * ```typescript
 * const search = createLocationSearch();
 * search.addEventListener('valuechange', (event) => {
 *     const { value } = (event as CustomEvent<TypeaheadValueChangeDetail<GeoName>>).detail;
 *     map.zoomTo(value.longitude, value.latitude);
 * });
 * ```
 *
 * @param service - The service to ask; the Canadian names, in English, by default
 */
const createLocationSearch = (
    service: GeoNamesService = GEONAMES_EN
): Typeahead<GeoName> => {
    const search = new Typeahead<GeoName>();
    search.source = createGeoNamesSource(service);
    search.itemLabel = formatGeoName;
    search.minLength = DEFAULTS.minLength;
    search.label = DEFAULTS.label;
    search.placeholder = DEFAULTS.placeholder;
    search.errorText = DEFAULTS.errorText;
    return search;
};

export { createLocationSearch };
