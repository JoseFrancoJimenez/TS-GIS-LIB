import './typeahead.css';
import * as TypeaheadConstants from './typeahead.constants';
import type {
    TypeaheadElements,
    TypeaheadSearchErrorDetail,
    TypeaheadSource,
    TypeaheadValueChangeDetail,
} from './typeahead.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Dropdown } from '@/ui/dropdown';
import type {
    DropdownPredicate,
    DropdownRender,
    DropdownSelectDetail,
} from '@/ui/dropdown';

const css = TypeaheadConstants.CSS_CLASSES;
const { DEFAULTS } = TypeaheadConstants;

/**
 * What the typeahead is doing: nothing (the list is closed), waiting for the
 * answer, showing what it found, having found nothing, or having failed.
 */
type SearchState = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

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
 * - `itemLabel` property: the text of an item, a function (by default the item
 *   as text, which only suits strings). It is what the field shows after a pick,
 *   and what the list shows when there is no `renderItem`.
 * - `renderItem`, `isItemDisabled` and `isItemSelectable` properties: as in the
 *   `Dropdown` (see it): how the list draws an item, which items are shown
 *   dimmed and cannot be picked, and which ones are headings of groups.
 * - `flip` attribute (or property): whether the list may go above the field
 *   when it does not fit under it and does fit above, as in the `Dropdown`. Off
 *   by default: the list is always under the field.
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
 * - `placeholder` attribute: what the field shows with no text. `label`
 *   attribute: its accessible name, which a screen reader needs since the field
 *   does not have a visible label of its own. `disabled` attribute: it does not
 *   search.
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
 * It is the text field that has the focus, with the list as its `aria-controls`
 * and the active item as its `aria-activedescendant`: `focus()` focuses it.
 *
 * CSS variables on the host: `--typeahead-width` (default 16rem),
 * `--typeahead-background`, `--typeahead-color`, `--typeahead-border-color`,
 * `--typeahead-radius`, `--typeahead-padding` (of the field) and
 * `--typeahead-error-color`. The dropdown's own variables (`--dropdown-*`) work
 * on the host too.
 */
class Typeahead<T = unknown> extends WebComponent<TypeaheadElements> {
    static readonly tagName: string = TypeaheadConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...TypeaheadConstants.OBSERVED_ATTRIBUTES];
    }

    #dropdown = new Dropdown<T>();
    #source: TypeaheadSource<T> = async () => [];
    #value: T | undefined;
    /** The text of the field: what the user typed, or the label of the value. */
    #query = '';
    #itemLabel: (item: T) => string = (item) => String(item);
    #renderItem: DropdownRender<T> | null = null;
    /** What the dropdown draws: the page's `renderItem`, or the label. */
    #drawItem = (item: T): Node | string =>
        (this.#renderItem ?? this.#itemLabel)(item);

    #state: SearchState = 'idle';
    /** Counts the searches, so that only the last one is heard. */
    #searchId = 0;
    #timer: number | undefined;
    /** Cancels the request of the search that is waiting for its answer. */
    #request: AbortController | null = null;

    constructor() {
        super();
        this.#dropdown.renderItem = this.#drawItem;
    }

    /** Finds the items for what was typed. */
    get source(): TypeaheadSource<T> {
        return this.#source;
    }

    set source(source: TypeaheadSource<T>) {
        this.#source = source;
    }

    /** The picked item, if there is one. */
    get value(): T | undefined {
        return this.#value;
    }

    set value(value: T | undefined) {
        this.#abandonSearch();
        this.#value = value;
        this.#query = value === undefined ? '' : this.#itemLabel(value);
        this.#syncText();
    }

    /** The text in the field. */
    get query(): string {
        return this.#query;
    }

    set query(query: string) {
        this.#abandonSearch();
        this.#value = undefined;
        this.#query = query;
        this.#syncText();
    }

    /** The text of an item. */
    get itemLabel(): (item: T) => string {
        return this.#itemLabel;
    }

    set itemLabel(itemLabel: (item: T) => string) {
        this.#itemLabel = itemLabel;
        // Both the field and the list (if it has no `renderItem`) use it.
        this.#dropdown.renderItem = this.#drawItem;
        if (this.#value !== undefined) this.#query = itemLabel(this.#value);
        this.#syncText();
    }

    /** How the list draws an item; `null` draws its `itemLabel`. */
    get renderItem(): DropdownRender<T> | null {
        return this.#renderItem;
    }

    set renderItem(render: DropdownRender<T> | null) {
        this.#renderItem = render;
        this.#dropdown.renderItem = this.#drawItem;
    }

    /** Which items are disabled: in the list, but not to be picked. */
    get isItemDisabled(): DropdownPredicate<T> {
        return this.#dropdown.isItemDisabled;
    }

    set isItemDisabled(isDisabled: DropdownPredicate<T>) {
        this.#dropdown.isItemDisabled = isDisabled;
    }

    /** Which items can be chosen: the others are not options. */
    get isItemSelectable(): DropdownPredicate<T> {
        return this.#dropdown.isItemSelectable;
    }

    set isItemSelectable(isSelectable: DropdownPredicate<T>) {
        this.#dropdown.isItemSelectable = isSelectable;
    }

    /** Whether the list may go above the field when there is no room under it. */
    get flip(): boolean {
        return this.hasAttribute('flip');
    }

    set flip(flip: boolean) {
        this.toggleAttribute('flip', flip);
    }

    /** What the field shows with no text. */
    get placeholder(): string {
        return this.getAttribute('placeholder') ?? '';
    }

    set placeholder(value: string) {
        this.setAttribute('placeholder', value);
    }

    /** Accessible name of the field. */
    get label(): string {
        return this.getAttribute('label') ?? '';
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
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

    /** Focuses the field. */
    focus(options?: FocusOptions): void {
        this.whenRendered(() => this.elems.input.focus(options));
    }

    afterRender(): void {
        const { field, input } = this.elems;

        // The list goes under the whole field, as wide as it is.
        this.#dropdown.classList.add(css.dropdown);
        this.#dropdown.anchor = field;
        field.append(this.#dropdown);
        input.setAttribute('aria-controls', this.#dropdown.listId);

        input.addEventListener('input', this.#onInput);
        input.addEventListener('keydown', this.#onKeyDown);
        input.addEventListener('focus', this.#onFocus);
        input.addEventListener('blur', this.#onBlur);
        this.#dropdown.addEventListener('itemselect', this.#onItemSelect);
        this.#dropdown.addEventListener('activechange', this.#onActiveChange);

        this.#syncAttributes();
        this.#syncText();
        this.#syncState();
    }

    /** A search in flight is of no use to an element that left the page. */
    disconnectedCallback(): void {
        this.#abandonSearch();
    }

    /** Every attribute it observes is synced the same way. */
    attributeChangedCallback(
        _name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;
        this.#syncAttributes();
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

    /** The value of a number attribute, or `fallback` if it is not one. */
    #numberAttribute(name: string, fallback: number): number {
        const raw = this.getAttribute(name);
        const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
        return Number.isFinite(value) && value >= 0 ? value : fallback;
    }

    /**
     * The placeholder, the name, whether it can be used, the texts and the
     * list's side.
     */
    #syncAttributes(): void {
        const { input } = this.elems;

        input.placeholder = this.placeholder;
        if (this.label) input.setAttribute('aria-label', this.label);
        else input.removeAttribute('aria-label');
        this.#dropdown.label = this.label;
        this.#dropdown.flip = this.flip;

        input.disabled = this.disabled;
        if (this.disabled) this.#abandonSearch();
        else this.#syncState();
    }

    /** The field shows the text there is. */
    #syncText(): void {
        if (!this.rendered) return;
        this.elems.input.value = this.#query;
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

    /** Puts the list in `state`, with `items` if there are any to show. */
    #show(state: SearchState, items: readonly T[] = []): void {
        this.#state = state;
        this.#dropdown.items = items;
        this.#dropdown.open = state !== 'idle';
        this.#syncState();
    }

    /** What the list, the field and the screen reader say of the state. */
    #syncState(): void {
        const state = this.#state;
        const message = this.#messageOf(state);
        this.#dropdown.message = message;
        this.classList.toggle(css.failed, state === 'error');

        if (!this.rendered) return;
        const { input, status } = this.elems;

        // Told to a screen reader when there is nothing to move through. The
        // wait is not: it would be said at every key.
        status.textContent =
            state === 'empty' || state === 'error' ? message : '';

        // The list is there for assistive technology only when it has items.
        const expanded = this.#dropdown.open && this.#dropdown.items.length > 0;
        input.setAttribute('aria-expanded', String(expanded));
        if (expanded && this.#dropdown.activeId) {
            input.setAttribute(
                'aria-activedescendant',
                this.#dropdown.activeId
            );
        } else {
            input.removeAttribute('aria-activedescendant');
        }
    }

    /** The text the list shows in place of the items, in `state`. */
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

    #onBlur = (): void => {
        this.#abandonSearch();
    };

    #onKeyDown = (event: KeyboardEvent): void => {
        if (this.disabled) return;
        const listOpen = this.#dropdown.open && this.#dropdown.items.length > 0;

        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp':
                event.preventDefault();
                if (listOpen) {
                    this.#dropdown.move(event.key === 'ArrowDown' ? 1 : -1);
                } else if (this.#state === 'idle') {
                    // Suggestions for the text there is.
                    this.#startSearch();
                }
                break;

            case 'Enter':
                // With an active item it is a pick, not a submit of the form
                // the typeahead may be in.
                if (listOpen && this.#dropdown.activeIndex >= 0) {
                    event.preventDefault();
                    this.#dropdown.selectActive();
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

    /** The user picked an item (a click, or Enter on the active one). */
    #onItemSelect = (event: Event): void => {
        event.stopPropagation();
        const { item } = (event as CustomEvent<DropdownSelectDetail<T>>).detail;

        const changed = !Object.is(item, this.#value);
        this.#abandonSearch();
        this.#value = item;
        this.#query = this.#itemLabel(item);
        this.#syncText();

        if (!changed) return;
        this.dispatchEvent(
            new CustomEvent<TypeaheadValueChangeDetail<T>>(
                TypeaheadConstants.VALUE_CHANGE_EVENT,
                { detail: { value: item }, bubbles: true }
            )
        );
    };

    #onActiveChange = (event: Event): void => {
        event.stopPropagation();
        this.#syncState();
    };
}

/** Registers the typeahead as a custom element. */
customElements.define(Typeahead.tagName, Typeahead);

export { Typeahead };
