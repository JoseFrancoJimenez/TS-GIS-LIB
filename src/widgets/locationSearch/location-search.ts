import { GEONAMES_EN } from './geonames.constants';
import { createGeoNamesSource, formatGeoName } from './geonames';
import type { GeoName, GeoNamesService } from './geonames.types';
import * as LocationSearchConstants from './location-search.constants';
import type { LibMap } from '@/components/mapping';
import { Typeahead } from '@/ui/combobox';
import type { TypeaheadValueChangeDetail } from '@/ui/combobox';

const { DEFAULTS, WARNINGS } = LocationSearchConstants;

/**
 * A search for places: a `Typeahead<GeoName>` that looks the text up in a
 * geographical names service and shows the name, location and province of each
 * place. The texts (`label`, `placeholder`, `emptyText`, `loadingText`,
 * `errorText`) are its properties and attributes: the page translates them.
 *
 * It acts on a map, which the page gives it with `map`: the place the user
 * picks is where the map goes (`map.zoomTo()`), and the text is cleared. Without
 * a map the text stays (in development it warns). It does not know the panel it
 * is in: it dispatches `valuechange` as any typeahead, and the page closes the
 * panel if it wants.
 *
 * ```typescript
 * const search = new LocationSearch();
 * search.map = map;
 * search.addEventListener('valuechange', () => panel.close());
 * ```
 *
 * - `map` property: the map it moves. Setting the value from the page does not
 *   move it: only what the user picks does.
 * - `service` property: the service it asks; the Canadian names in English by
 *   default (`GEONAMES_FR` is the French one). Set it before the user searches.
 * - `min-length`, `label`, `placeholder` and `error-text` have a default (3
 *   letters, and the texts in `location-search.constants.ts`) that applies while
 *   the page does not set them. A text the page sets empty stays empty.
 */
class LocationSearch extends Typeahead<GeoName> {
    static readonly tagName: string = LocationSearchConstants.tagName;

    #map: LibMap | null = null;
    #service: GeoNamesService = GEONAMES_EN;

    constructor() {
        super();
        this.source = createGeoNamesSource(this.#service);
        this.itemLabel = formatGeoName;
    }

    /** The map it moves to the place that the user picked. */
    set map(map: LibMap | null) {
        this.#map = map;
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

    /** What the user picks is where the map goes. */
    afterRender(): void {
        super.afterRender();
        this.addEventListener('valuechange', this.#onValueChange);
    }

    #onValueChange = (event: Event): void => {
        if (!this.#map) {
            if (import.meta.env.DEV) console.warn(WARNINGS.noMap);
            return;
        }

        const { value } = (
            event as CustomEvent<TypeaheadValueChangeDetail<GeoName>>
        ).detail;
        this.#map.zoomTo(value.longitude, value.latitude);
        this.query = '';
    };
}

/** Registers the location search as a custom element. */
customElements.define(LocationSearch.tagName, LocationSearch);

export { LocationSearch };
