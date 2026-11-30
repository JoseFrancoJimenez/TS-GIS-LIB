import './dropdown.css';
import * as DropdownConstants from './dropdown.constants';
import type {
    DropdownActiveChangeDetail,
    DropdownElements,
    DropdownPredicate,
    DropdownRender,
    DropdownSelectDetail,
} from './dropdown.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { generateId } from '@/utils/core';

const css = DropdownConstants.CSS_CLASSES;

/**
 * Dropdown component: a floating list of items that opens under an element
 * (its `anchor`) and has the width of it. It is the list that a select or a
 * typeahead shows, and nothing more: it knows neither where the items come from
 * (a list the page has, or the answer to a request that has not come back) nor
 * what the anchor is, and it does not filter.
 *
 * The dropdown never takes the focus: it stays where it was, in the input or
 * button the user is on, which is what drives the list. Whoever owns it opens
 * it (`open`), moves through it (`move()`, `activeIndex`) and picks the active
 * item (`selectActive()`) from its own key presses; a click on an item picks
 * it too. It does not close itself when an item is picked: that is up to the
 * owner, who hears `itemselect`.
 *
 * ```typescript
 * const dropdown = new Dropdown<Layer>();
 * dropdown.anchor = input;
 * dropdown.items = layers;
 * dropdown.renderItem = (layer) => layerRow(layer);
 * dropdown.addEventListener('itemselect', (event) => {
 *     const { item } = (event as CustomEvent<DropdownSelectDetail<Layer>>).detail;
 *     input.value = item.name;
 *     dropdown.open = false;
 * });
 * document.body.append(dropdown);
 * dropdown.open = true;
 * ```
 *
 * - `items` property: what the list shows, of any type. The list is drawn again
 *   and no item is active. With no items the dropdown is not shown, even if it
 *   is `open`, unless it has a `message`.
 * - `message` property: a line of text shown in place of the list (what a
 *   typeahead says while it searches, or when it found nothing), by default
 *   none. While there is one the list is hidden, so the owner clears the items
 *   first. It is not announced: a screen reader user is told by the owner (the
 *   dropdown is not on the screen, so a live region in it would not be heard).
 * - `renderItem` property: how an item is drawn, a function from the item to a
 *   string (shown as text, never parsed as HTML) or to a node (put in the
 *   option as it is, to show an icon, two lines...). By default it is the
 *   item as text, which is only useful for strings: any other item needs it.
 *   The dropdown makes the option (role, id, selected and active state, click),
 *   so the function only fills it.
 * - `isItemDisabled` property: a function from an item to whether it is
 *   disabled (by default none). A disabled item is an option that cannot be
 *   used now: it is in the list, dimmed and with `aria-disabled`, and it cannot
 *   be picked (Enter, or a click, does nothing). It is not skipped: the keys and
 *   the mouse stop on it, as the ARIA Authoring Practices ask of the options of
 *   a listbox, so that a screen reader user, who finds things by moving the
 *   focus, learns it is there.
 * - `isItemSelectable` property: a function from an item to whether it is an
 *   option at all (by default all are). One that is not is a heading: plain
 *   text (bold and dim) with no `role="option"`, which the keys skip and the
 *   mouse passes over. It heads a group: the items that follow it, up to the
 *   next heading, are inside an element with `role="group"` that it names
 *   (`aria-labelledby`), as in the Authoring Practices' listbox with grouped
 *   options. Items before the first heading belong to no group.
 *
 *   Both are asked when the options are drawn (when `items`, `renderItem` or
 *   either of them change), so if what they look at changes, assign `items`
 *   again. If the active item stops being an option, none is active.
 * - `anchor` property: the element the list goes under. It is set by whoever
 *   puts the dropdown to use: the dropdown does not look for it. The list is
 *   placed when it is shown and follows the anchor when the anchor changes
 *   size, the page scrolls or the window is resized. It is under the anchor,
 *   unless `flip` is on.
 * - `flip` attribute (or property): whether the list may go above the anchor.
 *   Off by default: the list is under the anchor, however little room there is.
 *   On, it goes above the anchor (`is-above` on the host) when it does not fit
 *   under it and does fit above; if it fits in neither, it stays under it.
 * - `open` attribute: whether the list is open.
 * - `label` attribute: the accessible name of the list. The owner can also
 *   point to it with `aria-controls` (`listId`) and `aria-activedescendant`
 *   (`activeId`, which changes with `activechange`).
 * - `value` property: the item shown as selected (`aria-selected`, bold). It
 *   is set by a pick, or by the owner for an item it already knows; setting it
 *   does not dispatch anything.
 * - `activeIndex` property: the item the keys are on, `-1` (or out of range, or
 *   a heading) for none. `move(delta)` moves it and wraps at the ends, skipping
 *   the headings; with none active, `1` goes to the first and `-1` to the last.
 *   The mouse sets it too. A disabled item can be the active one, but
 *   `selectActive()` does not pick it.
 * - `itemselect` event (bubbles): the user picked an item, `{ item, index }` as
 *   detail. `activechange` event (bubbles): the active item changed, whoever
 *   changed it, `{ index, id }` as detail.
 *
 * When the browser supports it, the list is a popover in the top layer, so no
 * element that clips or stacks above its container (a panel, a toolbar of the
 * map shell) can cut it or cover it, wherever the dropdown is added.
 *
 * CSS variables on the host: `--dropdown-background`, `--dropdown-color`,
 * `--dropdown-border-color`, `--dropdown-radius`, `--dropdown-shadow` and
 * `--dropdown-max-height` (of the list, which scrolls past it),
 * `--dropdown-item-padding`, `--dropdown-separator-color`,
 * `--dropdown-active-background` and `--dropdown-active-color` (of an item),
 * `--dropdown-disabled-color` and `--dropdown-disabled-active-background` (of
 * a disabled one), `--dropdown-heading-color` and
 * `--dropdown-heading-background` (of a heading), `--dropdown-message-color`
 * (of the message), `--dropdown-gap` and `--dropdown-min-width` (of the host)
 * and `--dropdown-z-index` (for browsers without popovers).
 */
class Dropdown<T = unknown> extends WebComponent<DropdownElements> {
    static readonly tagName: string = DropdownConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...DropdownConstants.OBSERVED_ATTRIBUTES];
    }

    #items: readonly T[] = [];
    #message = '';
    #options: HTMLElement[] = [];
    #renderItem: DropdownRender<T> = (item) => String(item);
    #isItemDisabled: DropdownPredicate<T> = () => false;
    #isItemSelectable: DropdownPredicate<T> = () => true;
    /** Whether each item was disabled when the options were drawn. */
    #disabled: boolean[] = [];
    /** Whether each item could be selected when the options were drawn. */
    #selectable: boolean[] = [];
    #value: T | undefined;
    #activeIndex = -1;
    #anchor: HTMLElement | null = null;
    #listId = generateId('dropdown-list');

    /** Whether the list is on the screen: it is open and has items. */
    #isShown = false;
    /** Whether the host has been put in the top layer. */
    #popoverOpen = false;
    /** The listeners that follow the anchor, while the list is shown. */
    #tracking: AbortController | null = null;
    /** Where the mouse was, to tell a move from a scroll under the mouse. */
    #pointer: { x: number; y: number } | null = null;

    /** Whether the list is open. */
    get open(): boolean {
        return this.hasAttribute('open');
    }

    set open(value: boolean) {
        this.toggleAttribute('open', value);
    }

    /** Accessible name of the list. */
    get label(): string {
        return this.getAttribute('label') ?? '';
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    /** The items the list shows. */
    get items(): readonly T[] {
        return this.#items;
    }

    set items(items: readonly T[]) {
        this.#items = [...items];
        const hadActive = this.#activeIndex !== -1;
        this.#activeIndex = -1;
        this.#renderOptions();
        if (hadActive) this.#announceActive();
    }

    /** The text shown in place of the list, empty for none. */
    get message(): string {
        return this.#message;
    }

    set message(message: string) {
        this.#message = message;
        this.#syncMessage();
        this.#sync();
    }

    /** How an item is drawn. */
    get renderItem(): DropdownRender<T> {
        return this.#renderItem;
    }

    set renderItem(render: DropdownRender<T>) {
        this.#renderItem = render;
        this.#renderOptions();
    }

    /** Which items are disabled: in the list, but not to be picked. */
    get isItemDisabled(): DropdownPredicate<T> {
        return this.#isItemDisabled;
    }

    set isItemDisabled(isDisabled: DropdownPredicate<T>) {
        this.#isItemDisabled = isDisabled;
        this.#renderOptions();
    }

    /** Which items are options: the others are headings, only text. */
    get isItemSelectable(): DropdownPredicate<T> {
        return this.#isItemSelectable;
    }

    set isItemSelectable(isSelectable: DropdownPredicate<T>) {
        this.#isItemSelectable = isSelectable;
        this.#renderOptions();
        this.#dropActive();
    }

    /** The element the list goes under. */
    get anchor(): HTMLElement | null {
        return this.#anchor;
    }

    set anchor(anchor: HTMLElement | null) {
        this.#anchor = anchor;
        if (!this.#isShown) return;
        this.#stopTracking();
        this.#startTracking();
        this.#reposition();
    }

    /**
     * Whether the list goes above the anchor when it does not fit under it and
     * does fit above. Off by default: it is always under the anchor.
     */
    get flip(): boolean {
        return this.hasAttribute('flip');
    }

    set flip(flip: boolean) {
        this.toggleAttribute('flip', flip);
    }

    /** The item shown as selected, if it is one of the items. */
    get value(): T | undefined {
        return this.#value;
    }

    set value(value: T | undefined) {
        this.#value = value;
        this.#syncSelected();
    }

    /** Position of the active item, `-1` when there is none. */
    get activeIndex(): number {
        return this.#activeIndex;
    }

    set activeIndex(index: number) {
        this.#setActive(index, true);
    }

    /** The active item. */
    get activeItem(): T | undefined {
        return this.#items[this.#activeIndex];
    }

    /** `id` of the option of the active item, empty when there is none. */
    get activeId(): string {
        return this.#options[this.#activeIndex]?.id ?? '';
    }

    /** `id` of the list, for the owner's `aria-controls`. */
    get listId(): string {
        return this.#listId;
    }

    /**
     * Moves the active item `delta` items on (back if it is negative), wrapping
     * at the ends and skipping the headings. A disabled item is not skipped.
     */
    move(delta: number): void {
        const step = delta < 0 ? -1 : 1;
        // With none active, the first step goes to the first item (or the last).
        let index = this.#activeIndex;
        if (index < 0 && step < 0) index = this.#items.length;

        for (let hop = 0; hop < Math.abs(delta); hop++) {
            index = this.#nextOption(index, step);
            if (index < 0) return;
        }
        this.#setActive(index, true);
    }

    /**
     * Whether the item at `index` can be the active one: it is an option, a
     * disabled one included, and not a heading.
     */
    #isOption(index: number): boolean {
        return this.#selectable[index];
    }

    /** Whether the item at `index` can be picked: an option that is not disabled. */
    #canBePicked(index: number): boolean {
        return this.#selectable[index] && !this.#disabled[index];
    }

    /**
     * The first option after `from`, going `step` places at a time and
     * wrapping; `-1` if there is none.
     */
    #nextOption(from: number, step: number): number {
        const count = this.#items.length;
        let index = from;
        for (let tried = 0; tried < count; tried++) {
            index = (((index + step) % count) + count) % count;
            if (this.#isOption(index)) return index;
        }
        return -1;
    }

    /** Leaves none active if the active item is no longer an option. */
    #dropActive(): void {
        if (this.#activeIndex >= 0 && !this.#isOption(this.#activeIndex)) {
            this.#setActive(-1, false);
        }
    }

    /** Picks the active item, if there is one. */
    selectActive(): void {
        if (this.#activeIndex >= 0) this.#select(this.#activeIndex);
    }

    connectedCallback(): void {
        super.connectedCallback();
        this.#sync();
    }

    disconnectedCallback(): void {
        // A disconnected element leaves the top layer by itself.
        this.#popoverOpen = false;
        this.#isShown = false;
        this.#stopTracking();
        this.classList.remove(css.shown);
    }

    /** Wires the list, and draws the items there are. */
    afterRender(): void {
        // A popover with no light dismiss: the owner decides when it closes.
        this.setAttribute('popover', 'manual');
        this.#syncLabel();

        const { list, message } = this.elems;
        // The focus stays where it is, in the owner's input or button: a press
        // on an item (or on the message) would move it, and blur the input,
        // before the click.
        const keepFocus = (event: MouseEvent): void => event.preventDefault();
        list.addEventListener('mousedown', keepFocus);
        message.addEventListener('mousedown', keepFocus);
        list.addEventListener('click', this.#onClick);
        list.addEventListener('mousemove', this.#onMouseMove);

        this.#syncMessage();
        this.#renderOptions();
    }

    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;

        if (name === 'label') this.#syncLabel();
        else this.#sync();
    }

    /**
     * The list is a `div`, not a `ul`: it holds options and groups of them,
     * which are not `li`s, so `div`s are what is valid HTML.
     */
    html(): string {
        return `
            <div class="${css.list}" id="${this.#listId}" role="listbox" data-elem="list"></div>
            <div class="${css.message}" data-elem="message" hidden></div>
        `;
    }

    /** Shows the message in place of the list, or the list if there is none. */
    #syncMessage(): void {
        if (!this.rendered) return;

        const { list, message } = this.elems;
        message.textContent = this.#message;
        message.hidden = this.#message === '';
        list.hidden = this.#message !== '';
    }

    #syncLabel(): void {
        const { list } = this.elems;
        if (this.label) list.setAttribute('aria-label', this.label);
        else list.removeAttribute('aria-label');
    }

    /**
     * Draws the options again, one row per item (`#options` has them all, in
     * the order of the items), and puts them in the list.
     */
    #renderOptions(): void {
        if (!this.rendered) return;

        this.#selectable = this.#items.map((item) =>
            this.#isItemSelectable(item)
        );
        // Whether a heading is disabled means nothing.
        this.#disabled = this.#items.map(
            (item, index) =>
                this.#selectable[index] && this.#isItemDisabled(item)
        );
        this.#options = this.#items.map((item, index) =>
            this.#buildOption(item, index)
        );
        this.elems.list.replaceChildren(...this.#groupOptions());

        this.#syncSelected();
        this.#syncActive();
        this.#sync();
    }

    /**
     * The row of an item: an option, or a heading (only text). The text of an
     * item is set as text and a node is added as it is: nothing is parsed as
     * HTML.
     */
    #buildOption(item: T, index: number): HTMLElement {
        const row = document.createElement('div');
        row.id = `${this.#listId}-option-${index}`;
        row.className = css.option;
        if (!this.#selectable[index]) {
            // The label of its group: not an option, only text.
            row.setAttribute('role', 'presentation');
            row.classList.add(css.heading);
        } else {
            row.setAttribute('role', 'option');
            if (this.#disabled[index])
                row.setAttribute('aria-disabled', 'true');
        }
        row.append(this.#renderItem(item));
        return row;
    }

    /**
     * What goes in the list: a heading starts a group that holds it and the
     * options after it, and the options before the first heading are in none.
     */
    #groupOptions(): HTMLElement[] {
        const children: HTMLElement[] = [];
        let group: HTMLElement | null = null;

        for (const [index, row] of this.#options.entries()) {
            if (!this.#selectable[index]) {
                group = this.#buildGroup(row);
                children.push(group);
            } else if (group) {
                group.append(row);
            } else {
                children.push(row);
            }
        }
        return children;
    }

    /** A group named by its heading, which is its first row. */
    #buildGroup(heading: HTMLElement): HTMLElement {
        const group = document.createElement('div');
        group.className = css.group;
        group.setAttribute('role', 'group');
        group.setAttribute('aria-labelledby', heading.id);
        group.append(heading);
        return group;
    }

    /** Marks the option of `value` as selected. */
    #syncSelected(): void {
        this.#options.forEach((option, index) => {
            if (!this.#selectable[index]) return;
            const selected =
                this.#value !== undefined &&
                Object.is(this.#items[index], this.#value);
            option.setAttribute('aria-selected', String(selected));
        });
    }

    /** Marks the active option. */
    #syncActive(): void {
        this.#options.forEach((option, index) =>
            option.classList.toggle(css.active, index === this.#activeIndex)
        );
    }

    /**
     * Makes `index` the active item (none if it is not an item, or it is a
     * heading) and says so. `scroll` brings it into view: not for the mouse,
     * which is over it.
     */
    #setActive(index: number, scroll: boolean): void {
        const next =
            Number.isInteger(index) &&
            index >= 0 &&
            index < this.#items.length &&
            this.#isOption(index)
                ? index
                : -1;
        if (next === this.#activeIndex) return;

        this.#activeIndex = next;
        this.#syncActive();
        if (scroll) this.#scrollToActive();
        this.#announceActive();
    }

    #scrollToActive(): void {
        this.#options[this.#activeIndex]?.scrollIntoView?.({
            block: 'nearest',
        });
    }

    #announceActive(): void {
        this.dispatchEvent(
            new CustomEvent<DropdownActiveChangeDetail>(
                DropdownConstants.ACTIVE_CHANGE_EVENT,
                {
                    detail: { index: this.#activeIndex, id: this.activeId },
                    bubbles: true,
                }
            )
        );
    }

    /**
     * Picks the item at `index`, unless it is disabled or is a heading. The
     * list stays as it is.
     */
    #select(index: number): void {
        if (index < 0 || index >= this.#items.length) return;
        if (!this.#canBePicked(index)) return;

        const item = this.#items[index];
        this.#value = item;
        this.#syncSelected();
        this.#setActive(index, false);
        this.dispatchEvent(
            new CustomEvent<DropdownSelectDetail<T>>(
                DropdownConstants.ITEM_SELECT_EVENT,
                { detail: { item, index }, bubbles: true }
            )
        );
    }

    /** The position of the option `target` is in, or `-1`. */
    #indexOfOption(target: EventTarget | null): number {
        const option =
            target instanceof Element ? target.closest(`.${css.option}`) : null;
        return option ? this.#options.indexOf(option as HTMLElement) : -1;
    }

    #onClick = (event: MouseEvent): void => {
        this.#select(this.#indexOfOption(event.target));
    };

    /**
     * The mouse makes the item under it the active one, so there is only one
     * highlighted item. Browsers repeat the last mouse move after a scroll
     * (the keys scroll the list): without a change of place it is not the user.
     */
    #onMouseMove = (event: MouseEvent): void => {
        const last = this.#pointer;
        this.#pointer = { x: event.clientX, y: event.clientY };
        if (last && last.x === event.clientX && last.y === event.clientY) {
            return;
        }

        // Over a heading the active one stays where it was.
        const index = this.#indexOfOption(event.target);
        if (index >= 0 && this.#isOption(index)) this.#setActive(index, false);
    };

    /**
     * Shows the list when it is open and has something to show (items, or a
     * message), and hides it otherwise.
     */
    #sync(): void {
        if (!this.rendered) return;

        const hasContent = this.#items.length > 0 || this.#message !== '';
        const shown = this.open && hasContent && this.isConnected;
        if (shown === this.#isShown) {
            if (shown) this.#reposition();
            return;
        }

        this.#isShown = shown;
        if (shown) {
            this.classList.add(css.shown);
            this.#showPopover();
            this.#startTracking();
            this.#reposition();
            this.#scrollToActive();
        } else {
            this.#stopTracking();
            this.#hidePopover();
            this.classList.remove(css.shown);
        }
    }

    /** Puts the host in the top layer, where the browser has one. */
    #showPopover(): void {
        if (this.#popoverOpen || typeof this.showPopover !== 'function') return;
        this.showPopover();
        this.#popoverOpen = true;
    }

    #hidePopover(): void {
        if (!this.#popoverOpen) return;
        this.#popoverOpen = false;
        if (this.isConnected) this.hidePopover();
    }

    /**
     * Puts the list under the anchor, as wide as it is, or above it when it
     * does not fit under it and does fit above (if `flip` is on). If it fits
     * in neither, it stays under. The height is measured with the list under
     * the anchor and its final width, as the text wraps to the width.
     */
    #reposition(): void {
        const anchor = this.#anchor;
        if (!anchor) return;

        const rect = anchor.getBoundingClientRect();
        this.style.left = `${rect.left}px`;
        this.style.width = `${rect.width}px`;

        // The viewport a `fixed` box is placed in: without the scrollbars.
        const viewport = document.documentElement.clientHeight;

        this.classList.remove(css.above);
        let above = false;
        if (this.flip) {
            // What the list takes: its height and the gap that sets it apart.
            const gap = parseFloat(getComputedStyle(this).marginTop) || 0;
            const height = this.offsetHeight + gap;
            above = height > viewport - rect.bottom && height <= rect.top;
        }

        this.classList.toggle(css.above, above);
        // Above, it hangs from the anchor's top edge, so it grows upwards.
        this.style.top = above ? 'auto' : `${rect.bottom}px`;
        this.style.bottom = above ? `${viewport - rect.top}px` : '';
    }

    /**
     * While the list is shown, follows the anchor: it changes size, something
     * scrolls (the page, or a panel the anchor is in) or the window resizes.
     */
    #startTracking(): void {
        const controller = new AbortController();
        const { signal } = controller;
        this.#tracking = controller;

        const reposition = (event?: Event): void => {
            // The list scrolling its own items does not move the anchor.
            if (event?.target instanceof Node && this.contains(event.target)) {
                return;
            }
            this.#reposition();
        };
        document.addEventListener('scroll', reposition, {
            capture: true,
            passive: true,
            signal,
        });
        window.addEventListener('resize', reposition, { signal });

        if (this.#anchor && typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(() => reposition());
            observer.observe(this.#anchor);
            signal.addEventListener('abort', () => observer.disconnect());
        }
    }

    #stopTracking(): void {
        this.#tracking?.abort();
        this.#tracking = null;
    }
}

/** Registers the dropdown as a custom element. */
customElements.define(Dropdown.tagName, Dropdown);

export { Dropdown };
