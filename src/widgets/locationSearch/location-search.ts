import { GEONAMES_EN } from './geonames.constants';
import { createGeoNamesSource, formatGeoName } from './geonames';
import type { GeoName, GeoNamesService } from './geonames.types';
import * as LocationSearchConstants from './location-search.constants';
import { Typeahead } from '@/ui/typeahead';

const { DEFAULTS } = LocationSearchConstants;

/**
 * A search for places: a typeahead that looks the text up in a geographical
 * names service, with the name, the location and the province of each place in
 * the list. It is a `Typeahead<GeoName>` as any other, so the texts (`label`,
 * `placeholder`, `emptyText`, `loadingText`, `errorText`) are its properties
 * and attributes, and the page that sets them is the one that translates them.
 *
 * It does not know what is done with the place that was picked, nor where it
 * is: it tells it in `valuechange`, and whoever composes it moves the map,
 * clears the text, closes the panel it is in...
 *
 * ```typescript
 * const search = new LocationSearch();
 * search.addEventListener('valuechange', (event) => {
 *     const { value } = (event as CustomEvent<TypeaheadValueChangeDetail<GeoName>>).detail;
 *     map.zoomTo(value.longitude, value.latitude);
 * });
 * ```
 *
 * - `service` property: the service it asks; the Canadian names, in English,
 *   by default (`GEONAMES_FR` is the French one). Set it before the user
 *   searches.
 * - `min-length`, `label`, `placeholder` and `error-text` have a default of
 *   its own (3 letters, and the texts in `location-search.constants.ts`), that
 *   applies while the page does not set them: the defaults are what the
 *   getters return, no attribute is written. A text the page sets empty stays
 *   empty: unlike an icon-only button, a search can do without a placeholder.
 */
class LocationSearch extends Typeahead<GeoName> {
    static readonly tagName: string = LocationSearchConstants.tagName;

    #service: GeoNamesService = GEONAMES_EN;

    constructor() {
        super();
        this.source = createGeoNamesSource(this.#service);
        this.itemLabel = formatGeoName;
    }

    /** The service it asks. */
    get service(): GeoNamesService {
        return this.#service;
    }

    set service(service: GeoNamesService) {
        this.#service = service;
        this.source = createGeoNamesSource(service);
    }

    /** How many characters it takes to search: 3 unless the page sets another. */
    override get minLength(): number {
        return this.hasAttribute('min-length')
            ? super.minLength
            : DEFAULTS.minLength;
    }

    override set minLength(value: number) {
        super.minLength = value;
    }

    /** Accessible name of the field. */
    override get label(): string {
        return this.getAttribute('label') ?? DEFAULTS.label;
    }

    override set label(value: string) {
        super.label = value;
    }

    /** What the field shows with no text. */
    override get placeholder(): string {
        return this.getAttribute('placeholder') ?? DEFAULTS.placeholder;
    }

    override set placeholder(value: string) {
        super.placeholder = value;
    }

    /** What the list says when the search failed. */
    override get errorText(): string {
        return this.getAttribute('error-text') ?? DEFAULTS.errorText;
    }

    override set errorText(value: string) {
        super.errorText = value;
    }
}

/** Registers the location search as a custom element. */
customElements.define(LocationSearch.tagName, LocationSearch);

export { LocationSearch };
