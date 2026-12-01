import type { ElemsRecord } from '@/components';
import type { Typeahead } from '@/ui/typeahead';

/** What the page knows of a place. */
interface Place {
    name: string;
    country: string;
}

interface TypeaheadFlippingExampleElements extends ElemsRecord {
    typeahead: Typeahead<string>;
}

interface TypeaheadKnownExampleElements extends ElemsRecord {
    typeahead: Typeahead<string>;
    note: HTMLElement;
}

interface TypeaheadPlacesExampleElements extends ElemsRecord {
    typeahead: Typeahead<Place>;
    requests: HTMLElement;
    note: HTMLElement;
}

export type {
    Place,
    TypeaheadFlippingExampleElements,
    TypeaheadKnownExampleElements,
    TypeaheadPlacesExampleElements,
};
