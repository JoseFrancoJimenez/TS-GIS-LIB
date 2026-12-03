import './typeahead.css';
import * as TypeaheadConstants from './typeahead.constants';
import type {
    TypeaheadElements,
    TypeaheadSearchErrorDetail,
    TypeaheadSource,
    TypeaheadValueChangeDetail,
} from './typeahead.types';
import type { SearchState } from './typeahead.types';
import type { RootClasses } from '@/components';
import { Combobox } from '../base/combobox';
import { ACTIVE_CHANGE_EVENT, ITEM_SELECT_EVENT } from '@/ui/dropdown';
import type { DropdownSelectDetail } from '@/ui/dropdown';

const css = TypeaheadConstants.CSS_CLASSES;
const { DEFAULTS } = TypeaheadConstants;

/**
 * Typeahead component: a text field that suggests items as the user types. The
 * items come from a `source` the page gives, which is asked for what was typed
 * and answers with a promise; the suggestions are the list of a `Dropdown`
 * under the field. It does not know what the items are or where they come from:
 * a list the page has (an `async` function that filters it) or a request.
 * It does not position itself: place it with CSS or add it to a container.
 *
 * ```typescript
 * const typeahead = new Typeahead<Place>();
 * typeahead.label = 'Place';
 * typeahead.placeholder = 'Search a place';
 * typeahead.itemLabel = (place) => place.name;
 * typeahead.minLength = 3;
 * typeahead.source = async (query, signal) => {
 *     const response = await fetch(`/places?q=${encodeURIComponent(query)}`, {
 *         signal,
 *     });
 *     return response.json();
 * };
 * typeahead.addEventListener('valuechange', (event) => {
 *     const { value } = (event as CustomEvent<TypeaheadValueChangeDetail<Place>>)
 *         .detail;
 *     map.zoomTo(value);
 * });
 * container.append(typeahead);
 * ```
 *
 * - `source` property: `(query, signal) => Promise<items>`. It always returns
 *   a promise, so that data that is already there and data that has to be asked
 *   for are used alike. It is called once the user has stopped typing for
 *   `debounce`, and only for the last thing typed: an answer that comes back
 *   after the user typed more, picked an item or left the field is dropped, so
 *   a slow answer never replaces a newer one. `signal` is aborted when the
 *   search is given up for any of those reasons (also when the page sets the
 *   `value` or the `query`, disables the field or removes it), so a request
 *   that takes it (`fetch(url, { signal })`) is cancelled too; a source that
 *   does not use it is simply ignored. What a cancelled request fails with is
 *   not shown as an error. A search that already answered is not aborted
 *   afterwards. While it is waiting the list is not shown (the earlier
 *   suggestions are for another text): it says `loadingText`.
 * - `itemLabel`, `renderItem`, `isItemDisabled`, `isItemSelectable`, `flip`,
 *   `placeholder` and `label` properties, and the `disabled` attribute: as in
 *   any combobox (see `Combobox`). Here `itemLabel` is what
 *   the field shows after a pick, and a disabled typeahead does not search.
 * - `value` property: the picked item, `undefined` for none. The field shows
 *   its `itemLabel`. It is only there while the text is that label: when the
 *   user types, there is no value. Setting it writes the label in the field,
 *   and searches and dispatches nothing.
 * - `query` property: the text in the field. Setting it does not search, and
 *   there is no value then.
 * - `debounce` attribute: milliseconds to wait after the last key before
 *   searching, 300 by default; with 0 the search starts at once.
 *   `min-length` attribute: how many characters it takes to search, 1 by
 *   default; shorter text closes the list. With 0 the list also opens when the
 *   field gets the focus, to show everything (for data that is already there).
 * - `empty-text`, `loading-text` and `error-text` attributes: what the list
 *   says when the search found nothing, while it is searching and when it
 *   failed ("No matches", "Searching…", "The search failed" by default). They
 *   are not items: they do not go through `renderItem`, and they cannot be
 *   picked. When nothing was found or it failed, a screen reader is told too.
 * - `valuechange` event (bubbles): the user picked an item, `{ value }` as
 *   detail. Picking the item that is already the value changes nothing and is
 *   not announced. The typing itself is announced by the `input` event of the
 *   field, which bubbles as it always does. `searcherror` event (bubbles): the
 *   `source` failed, `{ query, error }` as detail.
 * - The arrow keys open the list for the text there is (when it is long
 *   enough) and move through it, Enter picks the active item, Escape (which
 *   then does not go on to whatever the typeahead is in, a panel that closes
 *   with it) or leaving the field close it.
 *
 * CSS variables on the host: `--typeahead-width` (default 16rem),
 * `--typeahead-background`, `--typeahead-color`, `--typeahead-border-color`,
 * `--typeahead-radius`, `--typeahead-padding` (of the field) and
 * `--typeahead-error-color`. The dropdown's own variables (`--dropdown-*`) work
 * on the host too.
 */
class Typeahead<T = unknown> extends Combobox<T, TypeaheadElements> {
    static readonly tagName: string = TypeaheadConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the typeahead follows: the ones of any combobox, and those of the search. */
    static get observedAttributes(): string[] {
        return [...TypeaheadConstants.OBSERVED_ATTRIBUTES];
    }

    protected readonly dropdownClass = css.dropdown;

    /** Finds the items for what was typed. */
    #source: TypeaheadSource<T> = async () => [];

    /** The picked item. */
    #value: T | undefined;

    /** The text of the field: what the user typed, or the label of the value. */
    #query = '';

    /** What the search is doing: idle, loading, ready, empty or error. */
    #state: SearchState = 'idle';

    /** Counts the searches, so that only the last one is heard. */
    #searchId = 0;

    /** The wait of `debounce` before the search starts. */
    #timer: number | undefined;

    /** Cancels the request of the search that is waiting for its answer. */
    #request: AbortController | null = null;

    /** Finds the items for what was typed. */
    get source(): TypeaheadSource<T> {
        return this.#source;
    }

    /** @param source - What finds the items: it gets the text and a signal that is aborted when the answer is not wanted. */
    set source(source: TypeaheadSource<T>) {
        this.#source = source;
    }

    /** The picked item, if there is one. */
    get value(): T | undefined {
        return this.#value;
    }

    /**
     * @param value - The item to pick, or `undefined` for none. The field shows
     * its label, and a search that was going is given up. Dispatches nothing.
     */
    set value(value: T | undefined) {
        this.#abandonSearch();
        this.#value = value;
        this.#query = value === undefined ? '' : this.itemLabel(value);
        this.syncText();
    }

    /** The text in the field. */
    get query(): string {
        return this.#query;
    }

    /**
     * @param query - The text to put in the field. There is no value then, and
     * a search that was going is given up. It does not search.
     */
    set query(query: string) {
        this.#abandonSearch();
        this.#value = undefined;
        this.#query = query;
        this.syncText();
    }

    /** Milliseconds to wait after the last key before searching. */
    get debounce(): number {
        return this.#numberAttribute('debounce', DEFAULTS.debounce);
    }

    set debounce(value: number) {
        this.setAttribute('debounce', String(value));
    }

    /** How many characters it takes to search. */
    get minLength(): number {
        return this.#numberAttribute('min-length', DEFAULTS.minLength);
    }

    set minLength(value: number) {
        this.setAttribute('min-length', String(value));
    }

    /** What the list says when the search found nothing. */
    get emptyText(): string {
        return this.getAttribute('empty-text') ?? DEFAULTS.emptyText;
    }

    set emptyText(value: string) {
        this.setAttribute('empty-text', value);
    }

    /** What the list says while the search is waiting for its answer. */
    get loadingText(): string {
        return this.getAttribute('loading-text') ?? DEFAULTS.loadingText;
    }

    set loadingText(value: string) {
        this.setAttribute('loading-text', value);
    }

    /** What the list says when the search failed. */
    get errorText(): string {
        return this.getAttribute('error-text') ?? DEFAULTS.errorText;
    }

    set errorText(value: string) {
        this.setAttribute('error-text', value);
    }

    /** Wires the input and the list, and shows what the typeahead has. */
    afterRender(): void {
        super.afterRender();
        const { input } = this.elems;

        input.addEventListener('input', this.#onInput);
        input.addEventListener('keydown', this.#onKeyDown);
        input.addEventListener('focus', this.#onFocus);
        input.addEventListener('blur', this.#onBlur);
        this.dropdown.addEventListener(ITEM_SELECT_EVENT, this.#onItemSelect);
        this.dropdown.addEventListener(
            ACTIVE_CHANGE_EVENT,
            this.#onActiveChange
        );

        this.syncAttributes();
        this.syncText();
        this.#syncState();
    }

    /** A search in flight is of no use to an element that left the page. */
    disconnectedCallback(): void {
        this.#abandonSearch();
    }

    /**
     * An editable text field, and a place for screen readers to be told what a
     * search found when it found nothing. The dropdown is added to the field
     * when it renders.
     */
    html(): string {
        return `
            <div class="${css.field}" data-elem="field">
                <input class="${css.input}" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" data-elem="input" />
            </div>
            <div class="${css.status}" role="status" data-elem="status"></div>
        `;
    }

    /** Besides what any combobox syncs: a typeahead that gets disabled gives up its search, and one that is enabled shows its state again (its texts may have changed). */
    protected override syncAttributes(): void {
        super.syncAttributes();
        if (this.disabled) this.#abandonSearch();
        else this.#syncState();
    }

    /**
     * The field shows the text there is: the label of the value while there is
     * one (the label may have changed), or what was typed.
     */
    protected syncText(): void {
        if (this.#value !== undefined) {
            this.#query = this.itemLabel(this.#value);
        }
        if (this.rendered) this.elems.input.value = this.#query;
    }

    /**
     * Reads an attribute as a number that is not negative.
     *
     * @param name - The attribute.
     * @param fallback - What it is when the attribute is not there or is not such a number.
     * @returns The number.
     */
    #numberAttribute(name: string, fallback: number): number {
        const raw = this.getAttribute(name);
        const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
        return Number.isFinite(value) && value >= 0 ? value : fallback;
    }

    /**
     * Gives up the search there is: what it will answer is not wanted, and the
     * request that is in flight is cancelled through its signal.
     */
    #cancelSearch(): void {
        this.#searchId++;
        window.clearTimeout(this.#timer);
        this.#timer = undefined;
        this.#request?.abort();
        this.#request = null;
    }

    /** Gives up the search there is, and closes the list. */
    #abandonSearch(): void {
        this.#cancelSearch();
        this.#show('idle');
    }

    /**
     * Searches for the text in the field, if it is long enough: the list says
     * it is searching until the `source` answers (after `debounce`), and then
     * shows what it found, or that it found nothing, or that it failed. Only
     * the answer to the last search is used.
     */
    #startSearch(): void {
        this.#cancelSearch();

        const query = this.#query;
        if (this.disabled || query.length < this.minLength) {
            this.#show('idle');
            return;
        }

        // The suggestions of the last text are not for this one.
        this.#show('loading');
        const searchId = this.#searchId;
        const request = new AbortController();
        this.#request = request;
        const run = (): void => void this.#search(query, searchId, request);

        if (this.debounce > 0) {
            this.#timer = window.setTimeout(run, this.debounce);
        } else {
            run();
        }
    }

    /**
     * Asks the `source` for the items of `query` and shows the answer, unless
     * the search (`searchId`) was given up meanwhile: a search that was given
     * up answers to nobody, and a request that was cancelled fails, and neither
     * is shown.
     */
    async #search(
        query: string,
        searchId: number,
        request: AbortController
    ): Promise<void> {
        try {
            const items = await this.#source(query, request.signal);
            if (searchId !== this.#searchId) return;
            this.#request = null;
            this.#show(items.length > 0 ? 'ready' : 'empty', items);
        } catch (error) {
            if (searchId !== this.#searchId) return;
            this.#request = null;
            this.#show('error');
            this.dispatchEvent(
                new CustomEvent<TypeaheadSearchErrorDetail>(
                    TypeaheadConstants.SEARCH_ERROR_EVENT,
                    { detail: { query, error }, bubbles: true }
                )
            );
        }
    }

    /**
     * Puts the list in a state, open unless it is idle.
     *
     * @param state - What the search is doing.
     * @param items - The items to show, if there are any.
     */
    #show(state: SearchState, items: readonly T[] = []): void {
        this.#state = state;
        this.dropdown.items = items;
        this.dropdown.open = state !== 'idle';
        this.#syncState();
    }

    /** What the list, the field and the screen reader say of the state. */
    #syncState(): void {
        const state = this.#state;
        const message = this.#messageOf(state);
        this.dropdown.message = message;
        this.classList.toggle(css.failed, state === 'error');

        if (!this.rendered) return;

        // Told to a screen reader when there is nothing to move through. The
        // wait is not: it would be said at every key.
        this.elems.status.textContent =
            state === 'empty' || state === 'error' ? message : '';
        this.syncAria();
    }

    /**
     * The text the list shows in place of the items.
     *
     * @param state - What the search is doing.
     * @returns The text; empty when the search is not waiting, empty or error.
     */
    #messageOf(state: SearchState): string {
        switch (state) {
            case 'loading':
                return this.loadingText;
            case 'empty':
                return this.emptyText;
            case 'error':
                return this.errorText;
            default:
                return '';
        }
    }

    /** The user typed: the text is not the label of the picked item any more. */
    #onInput = (): void => {
        this.#query = this.elems.input.value;
        this.#value = undefined;
        this.#startSearch();
    };

    /** With no minimum length the list opens on the focus, to show everything. */
    #onFocus = (): void => {
        if (this.minLength === 0 && this.#state === 'idle') this.#startSearch();
    };

    /** The field loses the focus: the search is given up and the list closes. */
    #onBlur = (): void => {
        this.#abandonSearch();
    };

    /**
     * The arrows move through the list, or ask for suggestions when it is
     * closed; Enter picks the active item; Escape gives up the search.
     *
     * @param event - The key.
     */
    #onKeyDown = (event: KeyboardEvent): void => {
        if (this.disabled) return;
        const listOpen = this.dropdown.open && this.dropdown.items.length > 0;

        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp':
                event.preventDefault();
                if (listOpen) {
                    this.dropdown.move(event.key === 'ArrowDown' ? 1 : -1);
                } else if (this.#state === 'idle') {
                    // Suggestions for the text there is.
                    this.#startSearch();
                }
                break;

            case 'Enter':
                // With an active item it is a pick, not a submit of the form
                // the typeahead may be in.
                if (listOpen && this.dropdown.activeIndex >= 0) {
                    event.preventDefault();
                    this.dropdown.selectActive();
                }
                break;

            case 'Escape':
                if (this.#state === 'idle') break;
                // What the typeahead is in (a panel) is not closed by this Escape.
                event.preventDefault();
                event.stopPropagation();
                this.#abandonSearch();
                break;
        }
    };

    /**
     * The user picked an item (a click, or Enter on the active one): it is the
     * value, and `valuechange` says so if the value changed.
     *
     * @param event - The `itemselect` of the list.
     */
    #onItemSelect = (event: Event): void => {
        event.stopPropagation();
        const { item } = (event as CustomEvent<DropdownSelectDetail<T>>).detail;

        const changed = !Object.is(item, this.#value);
        this.#abandonSearch();
        this.#value = item;
        this.syncText();

        if (!changed) return;
        this.dispatchEvent(
            new CustomEvent<TypeaheadValueChangeDetail<T>>(
                TypeaheadConstants.VALUE_CHANGE_EVENT,
                { detail: { value: item }, bubbles: true }
            )
        );
    };

    /**
     * The active item of the list changed: the field says it to assistive technology.
     *
     * @param event - The `activechange` of the list.
     */
    #onActiveChange = (event: Event): void => {
        event.stopPropagation();
        this.#syncState();
    };
}

/** Registers the typeahead as a custom element. */
customElements.define(Typeahead.tagName, Typeahead);

export { Typeahead };
