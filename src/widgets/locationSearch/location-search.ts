import type { GeoName } from './geonames.types';
import * as LocationSearchConstants from './location-search.constants';
import type { LibMap } from '@/components/mapping';
import { Typeahead } from '@/ui/combobox';
import type { TypeaheadValueChangeDetail } from '@/ui/combobox';

const { DEFAULTS, WARNINGS } = LocationSearchConstants;

/**
 * A search for places: a `Typeahead` of places, each with a name and a position.
 * It does not know where the places come from: the page gives it a `source` (a
 * function from the text to a promise of places, which calls whatever service
 * it wants). It shows the name of each place; the page can show more with
 * `itemLabel` or `renderItem`, as in any typeahead. The texts (`label`,
 * `placeholder`, `emptyText`, `loadingText`, `errorText`) are its properties and
 * attributes: the page translates them.
 *
 * It acts on a map, which the page gives it with `map`: the place the user
 * picks is where the map goes (`map.zoomTo()`), and the text is cleared. Without
 * a map the text stays (in development it warns). It does not know the panel it
 * is in: it dispatches `valuechange` as any typeahead, and the page closes the
 * panel if it wants.
 *
 * ```typescript
 * const search = new LocationSearch<Place>();
 * search.map = map;
 * search.source = async (text, signal) => placesNamed(text, signal);
 * search.itemLabel = (place) => `${place.name} (${place.province})`;
 * search.addEventListener('valuechange', () => panel.close());
 * ```
 *
 * - `map` property: the map it moves. Setting the value from the page does not
 *   move it: only what the user picks does.
 * - `source` property: how it finds the places for the text (as in any
 *   typeahead). Without one it finds nothing, and in development it warns.
 * - `min-length`, `label`, `placeholder` and `error-text` have a default (3
 *   letters, and the texts in `location-search.constants.ts`) that applies while
 *   the page does not set them. A text the page sets empty stays empty.
 */
class LocationSearch<T extends GeoName = GeoName> extends Typeahead<T> {
    static readonly tagName: string = LocationSearchConstants.tagName;

    /** The map it moves to the place that the user picked. */
    #map: LibMap | null = null;

    /** Gives it the source that finds nothing, and the name of a place as the label of an item. */
    constructor() {
        super();
        this.source = this.#noSource;
        this.itemLabel = (place) => place.name;
    }

    /** The map it moves to the place that the user picked. */
    /** @param map - The map to move, or `null` for none: a pick then warns, in development. */
    set map(map: LibMap | null) {
        this.#map = map;
    }

    /** How many characters it takes to search: 3 unless the page sets another. */
    override get minLength(): number {
        return this.hasAttribute('min-length')
            ? super.minLength
            : DEFAULTS.minLength;
    }

    /** @param value - How many characters it takes to search. */
    override set minLength(value: number) {
        super.minLength = value;
    }

    /** Accessible name of the field. */
    override get label(): string {
        return this.getAttribute('label') ?? DEFAULTS.label;
    }

    /** @param value - The accessible name of the field. */
    override set label(value: string) {
        super.label = value;
    }

    /** What the field shows with no text. */
    override get placeholder(): string {
        return this.getAttribute('placeholder') ?? DEFAULTS.placeholder;
    }

    /** @param value - What the field shows with no text. */
    override set placeholder(value: string) {
        super.placeholder = value;
    }

    /** What the list says when the search failed. */
    override get errorText(): string {
        return this.getAttribute('error-text') ?? DEFAULTS.errorText;
    }

    /** @param value - What the list says when the search failed. */
    override set errorText(value: string) {
        super.errorText = value;
    }

    /** What the user picks is where the map goes. */
    afterRender(): void {
        super.afterRender();
        this.addEventListener('valuechange', this.#onValueChange);
    }

    /** The source until the page gives one: it finds nothing. */
    #noSource = async (): Promise<T[]> => {
        if (import.meta.env.DEV) console.warn(WARNINGS.noSource);
        return [];
    };

    /**
     * The user picked a place: the map goes to it and the field is cleared.
     *
     * @param event - The `valuechange` of the typeahead.
     */
    #onValueChange = (event: Event): void => {
        if (!this.#map) {
            if (import.meta.env.DEV) console.warn(WARNINGS.noMap);
            return;
        }

        const { value } = (event as CustomEvent<TypeaheadValueChangeDetail<T>>)
            .detail;
        this.#map.zoomTo(value.longitude, value.latitude);
        this.query = '';
    };
}

/** Registers the location search as a custom element. */
customElements.define(LocationSearch.tagName, LocationSearch);

export { LocationSearch };
