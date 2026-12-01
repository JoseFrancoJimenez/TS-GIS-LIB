import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { PLACES } from './typeahead.constants';
import type { Place } from './typeahead.types';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Typeahead } from '@/ui/typeahead';
import type {
    TypeaheadSearchErrorDetail,
    TypeaheadSource,
    TypeaheadValueChangeDetail,
} from '@/ui/typeahead';

interface TypeaheadPlacesExampleElements extends ElemsRecord {
    typeahead: Typeahead<Place>;
    requests: HTMLElement;
    note: HTMLElement;
}

/**
 * What a server takes to answer. It stops waiting, and fails, when `signal` is
 * aborted, as a `fetch` that was given the signal does.
 */
const wait = (ms: number, signal: AbortSignal): Promise<void> =>
    new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        const onAbort = (): void => {
            clearTimeout(timer);
            reject(signal.reason);
        };

        signal.addEventListener('abort', onAbort, { once: true });
    });

/**
 * Data that takes time, drawn by the page. The typeahead is in the markup, with
 * its attributes; the `source` and how the items are drawn are set in
 * `afterRender()`.
 */
class TypeaheadPlacesExample extends WebComponent<TypeaheadPlacesExampleElements> {
    static readonly tagName: string = 'typeahead-places-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'typeahead-places-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/typeahead/places.ts';

    #requests = 0;
    #cancelled = 0;
    #lastQuery = '';

    afterRender(): void {
        const { typeahead } = this.elems;

        typeahead.itemLabel = (place) => place.name;
        typeahead.renderItem = this.#renderItem;
        this.#showRequests();

        typeahead.source = this.#search;
        typeahead.addEventListener('valuechange', this.#onValueChange);
        typeahead.addEventListener('searcherror', this.#onSearchError);
    }

    html(): string {
        const { tagName: typeahead } = Typeahead;

        return `
            ${seeFiles(TypeaheadPlacesExample.examplePath)}
            <div class="demo">
                <!-- Data that takes time: objects. \`itemLabel\` is what the
                     field shows for the item that was picked, and
                     \`renderItem\` how the list draws it. -->
                <${typeahead}
                    label="Place"
                    placeholder="Search a place (3 letters or more)"
                    min-length="3"
                    debounce="150"
                    data-elem="typeahead"
                ></${typeahead}>
                <small data-elem="requests"></small>
                <small data-elem="note">Nothing picked yet.</small>
            </div>
        `;
    }

    #showRequests(): void {
        this.elems.requests.textContent =
            `Requests made: ${this.#requests}, cancelled: ${this.#cancelled}` +
            (this.#requests > 0 ? ` (last: “${this.#lastQuery}”).` : '.');
    }

    #renderItem = (place: Place): HTMLElement => {
        const row = document.createElement('span');
        row.textContent = place.name;

        const country = document.createElement('small');
        country.className = 'demo-detail';
        country.textContent = ` · ${place.country}`;

        row.append(country);
        return row;
    };

    /**
     * The source is a request that this page makes up: the shorter the text,
     * the slower the answer, so that an old request is still waiting when a new
     * one is made; “fail” makes it fail. The source gets a `signal`, which is
     * aborted when the answer is no longer wanted (the user typed more, picked,
     * left the field...): here it ends the wait, as it does in a
     * `fetch(url, { signal })`.
     */
    #search: TypeaheadSource<Place> = async (query, signal) => {
        this.#requests += 1;
        this.#lastQuery = query;
        signal.addEventListener('abort', this.#onSearchAbort, { once: true });
        this.#showRequests();

        await wait(2000 - query.length * 300, signal);
        if (query.toLowerCase() === 'fail') {
            throw new Error('The server did not answer');
        }
        return PLACES.filter((place) =>
            place.name.toLowerCase().includes(query.toLowerCase())
        );
    };

    #onSearchAbort = (): void => {
        this.#cancelled += 1;
        this.#showRequests();
    };

    #onValueChange = (event: Event): void => {
        const { value } = (
            event as CustomEvent<TypeaheadValueChangeDetail<Place>>
        ).detail;
        this.elems.note.textContent = `valuechange: ${value.name}, ${value.country}`;
    };

    #onSearchError = (event: Event): void => {
        const { query, error } = (
            event as CustomEvent<TypeaheadSearchErrorDetail>
        ).detail;
        this.elems.note.textContent = `searcherror for “${query}”: ${String(error)}`;
    };
}

customElements.define(TypeaheadPlacesExample.tagName, TypeaheadPlacesExample);

export { TypeaheadPlacesExample };
