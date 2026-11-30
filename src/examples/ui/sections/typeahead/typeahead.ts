import '../../shared/layout.css';
import '../../shared/pair.css';
import './typeahead.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Typeahead } from '@/ui/typeahead';
import type {
    TypeaheadSearchErrorDetail,
    TypeaheadValueChangeDetail,
} from '@/ui/typeahead';

interface Place {
    name: string;
    country: string;
}

const PLACES: Place[] = [
    { name: 'Paris', country: 'France' },
    { name: 'Parma', country: 'Italy' },
    { name: 'Parkland', country: 'Canada' },
    { name: 'London', country: 'United Kingdom' },
    { name: 'Lisbon', country: 'Portugal' },
    { name: 'Lima', country: 'Peru' },
    { name: 'Lagos', country: 'Nigeria' },
    { name: 'Madrid', country: 'Spain' },
    { name: 'Marseille', country: 'France' },
    { name: 'Milan', country: 'Italy' },
    { name: 'Munich', country: 'Germany' },
    { name: 'Manchester', country: 'United Kingdom' },
];

/**
 * What a server takes to answer. It stops waiting, and fails, when `signal` is
 * aborted, as a `fetch` that was given the signal does.
 */
const wait = (ms: number, signal: AbortSignal): Promise<void> =>
    new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        signal.addEventListener(
            'abort',
            () => {
                clearTimeout(timer);
                reject(signal.reason);
            },
            { once: true }
        );
    });

const layerNames = [
    'Roads',
    'Railways',
    'Airports',
    'Rivers',
    'Lakes',
    'Buildings',
    'Power lines',
];

const findLayers = async (query: string): Promise<string[]> =>
    layerNames.filter((name) =>
        name.toLowerCase().includes(query.toLowerCase())
    );

interface TypeaheadExampleElements extends ElemsRecord {
    known: Typeahead<string>;
    knownNote: HTMLElement;
    places: Typeahead<Place>;
    requestsNote: HTMLElement;
    placesNote: HTMLElement;
    flipping: Typeahead<string>;
}

/**
 * Three typeaheads: data the page has, shown on the focus; data that takes
 * time, drawn by the page; and one whose list opens above it when there is no
 * room under it. The typeaheads are in the markup, with their attributes; the
 * `source` and how the items are drawn are set in `afterRender()`.
 */
class TypeaheadExample extends WebComponent<TypeaheadExampleElements> {
    static readonly tagName: string = 'typeahead-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Typeahead';
    static readonly sourcePath: string = 'src/ui/typeahead/typeahead.ts';
    static readonly description: string =
        'A text field that suggests items as the user types. It is a dropdown under an input: the page gives it a source, a function from what was typed to a promise of the items, and the typeahead does the rest. It always returns a promise, so data the page already has (an async function that filters a list) and data that has to be asked for are used alike. The arrows move through the suggestions, Enter or a click pick, Escape closes. The first one has the data already, so it does not wait and shows everything when the field gets the focus. In the second the answer takes time: the list says it is searching, the request of an older text is cancelled through the signal the source receives (the line under the field counts them; shorter texts answer slower here, to give it time to be cancelled), and the answer of an older text never replaces a newer one even when the source ignores the signal. A failed search (type “fail”) is told apart from one that found nothing (type “zzz”). The typeahead tells the page which item the user picked, and nothing when the page sets the value itself. The list is under the field, even if it does not fit there; with the flip attribute (or property), as in the third one, when there is no room under the field for the list and there is above it, it opens above it (scroll the page until the field is near the bottom of the window to see it).';

    #requests = 0;
    #cancelled = 0;
    #lastQuery = '';

    /** Gives each typeahead its source, and listens to what the user does. */
    afterRender(): void {
        this.#setUpKnown();
        this.#setUpPlaces();
        this.#setUpFlipping();
    }

    html(): string {
        const { tagName: typeahead } = Typeahead;

        return `
            <div class="pair">
                <div>
                    <small>Data the page has, shown on the focus.</small>
                    <div class="typeahead-demo">
                        <!-- Data the page has: strings. \`source\` is an async
                             function that filters the list. With \`debounce="0"\`
                             it does not wait for the user to stop typing, and with
                             a \`min-length\` of 0 the list opens on the focus with
                             everything. -->
                        <${typeahead}
                            label="Layer"
                            placeholder="Search a layer"
                            debounce="0"
                            min-length="0"
                            data-elem="known"
                        ></${typeahead}>
                        <small data-elem="knownNote">Nothing picked yet.</small>
                    </div>
                </div>

                <div>
                    <small>Data that takes time, drawn by the page.</small>
                    <div class="typeahead-demo">
                        <!-- Data that takes time: objects. \`itemLabel\` is what the
                             field shows for the item that was picked, and
                             \`renderItem\` how the list draws it. -->
                        <${typeahead}
                            label="Place"
                            placeholder="Search a place (3 letters or more)"
                            min-length="3"
                            debounce="150"
                            data-elem="places"
                        ></${typeahead}>
                        <small data-elem="requestsNote"></small>
                        <small data-elem="placesNote">Nothing picked yet.</small>
                    </div>
                </div>
            </div>

            <div class="pair">
                <div>
                    <small>Above the field when there is no room under it: flip is on.</small>
                    <div class="typeahead-demo">
                        <!-- \`flip\` is off by default: the list is under the field,
                             whatever room there is. On (the \`flip\` attribute or
                             property), with no room under the field and room above
                             it, the list opens above it. -->
                        <${typeahead}
                            label="Layer"
                            placeholder="Search a layer"
                            debounce="0"
                            min-length="0"
                            flip
                            data-elem="flipping"
                        ></${typeahead}>
                    </div>
                </div>
            </div>
        `;
    }

    #setUpKnown(): void {
        const { known, knownNote } = this.elems;

        known.source = findLayers;
        known.addEventListener('valuechange', (event) => {
            const { value } = (
                event as CustomEvent<TypeaheadValueChangeDetail<string>>
            ).detail;
            knownNote.textContent = `valuechange: ${value}`;
        });
    }

    /**
     * The source is a request that this page makes up: the shorter the text,
     * the slower the answer, so that an old request is still waiting when a new
     * one is made; “fail” makes it fail. The source gets a `signal`, which is
     * aborted when the answer is no longer wanted (the user typed more, picked,
     * left the field...): here it ends the wait, as it does in a
     * `fetch(url, { signal })`.
     */
    #setUpPlaces(): void {
        const { places, placesNote } = this.elems;

        places.itemLabel = (place) => place.name;
        places.renderItem = (place) => {
            const row = document.createElement('span');
            row.textContent = place.name;

            const country = document.createElement('small');
            country.textContent = ` · ${place.country}`;
            country.style.opacity = '0.7';

            row.append(country);
            return row;
        };

        this.#showRequests();

        places.source = async (query, signal) => {
            this.#requests += 1;
            this.#lastQuery = query;
            signal.addEventListener(
                'abort',
                () => {
                    this.#cancelled += 1;
                    this.#showRequests();
                },
                { once: true }
            );
            this.#showRequests();

            await wait(2000 - query.length * 300, signal);
            if (query.toLowerCase() === 'fail') {
                throw new Error('The server did not answer');
            }
            return PLACES.filter((place) =>
                place.name.toLowerCase().includes(query.toLowerCase())
            );
        };

        places.addEventListener('valuechange', (event) => {
            const { value } = (
                event as CustomEvent<TypeaheadValueChangeDetail<Place>>
            ).detail;
            placesNote.textContent = `valuechange: ${value.name}, ${value.country}`;
        });
        places.addEventListener('searcherror', (event) => {
            const { query, error } = (
                event as CustomEvent<TypeaheadSearchErrorDetail>
            ).detail;
            placesNote.textContent = `searcherror for “${query}”: ${String(error)}`;
        });
    }

    #setUpFlipping(): void {
        this.elems.flipping.source = findLayers;
    }

    #showRequests(): void {
        this.elems.requestsNote.textContent =
            `Requests made: ${this.#requests}, cancelled: ${this.#cancelled}` +
            (this.#requests > 0 ? ` (last: “${this.#lastQuery}”).` : '.');
    }
}

customElements.define(TypeaheadExample.tagName, TypeaheadExample);

export { TypeaheadExample };
