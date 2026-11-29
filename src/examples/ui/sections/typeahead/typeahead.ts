import '../../shared/layout.css';
import './typeahead.css';
import { Typeahead } from '@/ui/typeahead';
import type {
    TypeaheadSearchErrorDetail,
    TypeaheadValueChangeDetail,
} from '@/ui/typeahead';
import { captioned, pair } from '../../shared/pair';
import type { ExampleSection } from '../section.types';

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

export const typeaheadSection: ExampleSection = {
    id: 'typeahead',
    title: 'Typeahead',
    sourcePath: 'src/ui/typeahead/typeahead.ts',
    description:
        'A text field that suggests items as the user types. It is a dropdown under an input: the page gives it a source, a function from what was typed to a promise of the items, and the typeahead does the rest. It always returns a promise, so data the page already has (an async function that filters a list) and data that has to be asked for are used alike. The arrows move through the suggestions, Enter or a click pick, Escape closes. The first one has the data already, so it does not wait and shows everything when the field gets the focus. In the second the answer takes time: the list says it is searching, the request of an older text is cancelled through the signal the source receives (the line under the field counts them; shorter texts answer slower here, to give it time to be cancelled), and the answer of an older text never replaces a newer one even when the source ignores the signal. A failed search (type “fail”) is told apart from one that found nothing (type “zzz”). The typeahead tells the page which item the user picked, and nothing when the page sets the value itself. The list is under the field, even if it does not fit there; with the flip attribute (or property), as in the third one, when there is no room under the field for the list and there is above it, it opens above it (scroll the page until the field is near the bottom of the window to see it).',
    render(container) {
        // Data the page has: strings. `source` is an async function that
        // filters the list. With no `debounce` it does not wait for the user to
        // stop typing, and with a `minLength` of 0 the list opens on the focus
        // with everything.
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

        const known = new Typeahead<string>();
        known.label = 'Layer';
        known.placeholder = 'Search a layer';
        known.debounce = 0;
        known.minLength = 0;
        known.source = findLayers;

        const knownNote = document.createElement('small');
        knownNote.textContent = 'Nothing picked yet.';
        known.addEventListener('valuechange', (event) => {
            const { value } = (
                event as CustomEvent<TypeaheadValueChangeDetail<string>>
            ).detail;
            knownNote.textContent = `valuechange: ${value}`;
        });

        const knownBox = document.createElement('div');
        knownBox.className = 'typeahead-demo';
        knownBox.append(known, knownNote);

        // Data that takes time: objects. `itemLabel` is what the field shows
        // for the item that was picked, and `renderItem` how the list draws it.
        // The source is a request that this page makes up: the shorter the text,
        // the slower the answer, so that an old request is still waiting when a
        // new one is made; “fail” makes it fail. The source gets a `signal`,
        // which is aborted when the answer is no longer wanted (the user typed
        // more, picked, left the field...): here it ends the wait, as it does
        // in a `fetch(url, { signal })`.
        const places = new Typeahead<Place>();
        places.label = 'Place';
        places.placeholder = 'Search a place (3 letters or more)';
        places.minLength = 3;
        places.debounce = 150;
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

        let requests = 0;
        let cancelled = 0;
        let lastQuery = '';
        const requestsNote = document.createElement('small');
        const showRequests = (): void => {
            requestsNote.textContent =
                `Requests made: ${requests}, cancelled: ${cancelled}` +
                (requests > 0 ? ` (last: “${lastQuery}”).` : '.');
        };
        showRequests();

        places.source = async (query, signal) => {
            requests += 1;
            lastQuery = query;
            signal.addEventListener(
                'abort',
                () => {
                    cancelled += 1;
                    showRequests();
                },
                { once: true }
            );
            showRequests();

            await wait(2000 - query.length * 300, signal);
            if (query.toLowerCase() === 'fail') {
                throw new Error('The server did not answer');
            }
            return PLACES.filter((place) =>
                place.name.toLowerCase().includes(query.toLowerCase())
            );
        };

        const placesNote = document.createElement('small');
        placesNote.textContent = 'Nothing picked yet.';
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

        const placesBox = document.createElement('div');
        placesBox.className = 'typeahead-demo';
        placesBox.append(places, requestsNote, placesNote);

        // `flip` is off by default: the list is under the field, whatever room there
        // is. On (the `flip` attribute or property), with no room under the field
        // and room above it, the list opens above it.
        const flipping = new Typeahead<string>();
        flipping.label = 'Layer';
        flipping.placeholder = 'Search a layer';
        flipping.debounce = 0;
        flipping.minLength = 0;
        flipping.source = findLayers;
        flipping.flip = true;

        const flippingBox = document.createElement('div');
        flippingBox.className = 'typeahead-demo';
        flippingBox.append(flipping);

        const flippingRow = document.createElement('div');
        flippingRow.className = 'pair';
        flippingRow.append(
            captioned(
                'Above the field when there is no room under it: flip is on.',
                flippingBox
            )
        );

        container.append(
            pair(
                captioned('Data the page has, shown on the focus.', knownBox),
                captioned('Data that takes time, drawn by the page.', placesBox)
            ),
            flippingRow
        );
    },
};
