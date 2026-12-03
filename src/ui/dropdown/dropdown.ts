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
 * A floating list of items that opens under an element (its `anchor`) and has
 * its width. It is the list that a select or a typeahead shows, and nothing
 * more: it does not know where the items come from or what the anchor is, and
 * it does not filter.
 *
 * It never takes the focus: it stays in the input or button the owner is in.
 * The owner opens it (`open`), moves through it (`move()`, `activeIndex`) and
 * picks the active item (`selectActive()`) from its own key presses; a click on
 * an item picks it too. It does not close itself on a pick: the owner does, on
 * `itemselect`.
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
 * - `items`: what the list shows, of any type. Setting it draws the list again
 *   and leaves no item active. With no items it is not shown, even if `open`,
 *   unless it has a `message`.
 * - `message`: a line shown in place of the list (what a typeahead says while it
 *   searches or found nothing). While there is one the list is hidden, so the
 *   owner clears the items first. It is not announced: the owner tells screen
 *   readers.
 * - `renderItem`: how an item is drawn, from the item to a string (text, never
 *   parsed as HTML) or a node (an icon, two lines...). By default the item as
 *   text, which only suits strings. The dropdown makes the option; the function
 *   only fills it.
 * - `isItemDisabled`: which items are disabled (none by default). A disabled
 *   item is in the list, dimmed and with `aria-disabled`, and cannot be picked.
 *   The keys and the mouse do stop on it, as the ARIA Authoring Practices ask.
 * - `isItemSelectable`: which items are options (all by default). One that is
 *   not is a heading: bold, dim text with no `role="option"`, which the keys
 *   skip. It names a group (`role="group"`) with the items up to the next
 *   heading; items before the first heading are in no group.
 *   Both predicates are asked when the options are drawn: if what they look at
 *   changes, assign `items` again.
 * - `anchor`: the element the list goes under, set by the owner. The list is
 *   placed when shown and follows the anchor's size, scrolling and resizing.
 * - `flip` (attribute or property): whether the list may go above the anchor
 *   (`is-above` on the host) when it does not fit under it and does fit above.
 *   Off by default.
 * - `open` attribute: whether the list is open. `label` attribute: its
 *   accessible name; the owner can point to the list with `aria-controls`
 *   (`listId`) and `aria-activedescendant` (`activeId`).
 * - `value`: the item shown as selected (`aria-selected`, bold). A pick or the
 *   owner sets it; setting it dispatches nothing.
 * - `activeIndex`: the item the keys are on, `-1` for none. `move(delta)` moves
 *   it, wrapping at the ends and skipping headings; with none active, `1` goes
 *   to the first and `-1` to the last. The mouse sets it too. A disabled item
 *   can be active, but `selectActive()` does not pick it.
 * - `itemselect` event (bubbles): `{ item, index }`, the user picked an item.
 *   `activechange` event (bubbles): `{ index, id }`, the active item changed.
 *
 * When the browser supports it, the list is a popover in the top layer, so
 * nothing that clips or stacks above its container can cut it or cover it.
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

    /** The attributes the list follows: `open`, `label` and `flip`. */
    static get observedAttributes(): string[] {
        return [...DropdownConstants.OBSERVED_ATTRIBUTES];
    }

    /** The items the list shows. */
    #items: readonly T[] = [];

    /** The text shown in place of the list. */
    #message = '';

    /** The row of each item, in the order of the items. */
    #options: HTMLElement[] = [];

    /** How an item is drawn. */
    #renderItem: DropdownRender<T> = (item) => String(item);

    /** Which items are disabled. */
    #isItemDisabled: DropdownPredicate<T> = () => false;

    /** Which items are options (the others are headings). */
    #isItemSelectable: DropdownPredicate<T> = () => true;

    /** Whether each item was disabled when the options were drawn. */
    #disabled: boolean[] = [];
    /** Whether each item could be selected when the options were drawn. */
    #selectable: boolean[] = [];
    /** The item shown as selected. */
    #value: T | undefined;

    /** The position of the active item, `-1` for none. */
    #activeIndex = -1;

    /** The element the list goes under. */
    #anchor: HTMLElement | null = null;

    /** The `id` of the list. */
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

    /** @param value - `true` to open the list; it shows if it has items or a message. */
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

    /** @param items - The items. None is active afterwards. */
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

    /** @param message - The text; empty to show the list. */
    set message(message: string) {
        this.#message = message;
        this.#syncMessage();
        this.#sync();
    }

    /** How an item is drawn. */
    get renderItem(): DropdownRender<T> {
        return this.#renderItem;
    }

    /** @param render - Makes the content of the row of an item: text or a node. */
    set renderItem(render: DropdownRender<T>) {
        this.#renderItem = render;
        this.#renderOptions();
    }

    /** Which items are disabled: in the list, but not to be picked. */
    get isItemDisabled(): DropdownPredicate<T> {
        return this.#isItemDisabled;
    }

    /** @param isDisabled - Whether an item is disabled. */
    set isItemDisabled(isDisabled: DropdownPredicate<T>) {
        this.#isItemDisabled = isDisabled;
        this.#renderOptions();
    }

    /** Which items are options: the others are headings, only text. */
    get isItemSelectable(): DropdownPredicate<T> {
        return this.#isItemSelectable;
    }

    /** @param isSelectable - Whether an item is an option; the active item is dropped if it stops being one. */
    set isItemSelectable(isSelectable: DropdownPredicate<T>) {
        this.#isItemSelectable = isSelectable;
        this.#renderOptions();
        this.#dropActive();
    }

    /** The element the list goes under. */
    get anchor(): HTMLElement | null {
        return this.#anchor;
    }

    /** @param anchor - The element the list goes under, or `null` for none. */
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

    /** @param value - The item to show as selected, or `undefined` for none. */
    set value(value: T | undefined) {
        this.#value = value;
        this.#syncSelected();
    }

    /** Position of the active item, `-1` when there is none. */
    get activeIndex(): number {
        return this.#activeIndex;
    }

    /** @param index - The position of the item to make active; none if it is not an option. */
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
     *
     * @param delta - How many items, and which way: negative goes back.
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
     * Whether an item can be the active one: an option (a disabled one too), not a heading.
     *
     * @param index - The position of the item.
     */
    #isOption(index: number): boolean {
        return this.#selectable[index];
    }

    /**
     * Whether an item can be picked: an option that is not disabled.
     *
     * @param index - The position of the item.
     */
    #canBePicked(index: number): boolean {
        return this.#selectable[index] && !this.#disabled[index];
    }

    /**
     * The first option after `from`, going `step` places at a time and
     * wrapping; `-1` if there is none.
     *
     * @param from - The position to start from.
     * @param step - How many places each try goes, and which way.
     * @returns The position of the option.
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

    /** Shows the list if it is open and has something to show. */
    connectedCallback(): void {
        super.connectedCallback();
        this.#sync();
    }

    /** Gives up the top layer and stops following the anchor. */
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
        // Keep the focus in the owner's input or button: a press would blur it before the click.
        const keepFocus = (event: MouseEvent): void => event.preventDefault();
        list.addEventListener('mousedown', keepFocus);
        message.addEventListener('mousedown', keepFocus);
        list.addEventListener('click', this.#onClick);
        list.addEventListener('mousemove', this.#onMouseMove);

        this.#syncMessage();
        this.#renderOptions();
    }

    /**
     * Puts what changed in the list: its name, or whether it is shown. It does
     * nothing before the list is rendered.
     *
     * @param name - The attribute that changed.
     * @param oldValue - What it was, or `null` if it was not there.
     * @param newValue - What it is, or `null` if it was taken off.
     */
    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;

        if (name === 'label') this.#syncLabel();
        else this.#sync();
    }

    /** @returns The markup: `div`s, not a `ul`, because options and groups of them are not `li`s. */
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

    /** Puts the accessible name on the list. */
    #syncLabel(): void {
        const { list } = this.elems;
        if (this.label) list.setAttribute('aria-label', this.label);
        else list.removeAttribute('aria-label');
    }

    /** Draws the options again, one row per item, and puts them in the list. */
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
     * The row of an item: an option, or a heading (only text). Nothing is parsed as HTML.
     *
     * @param item - The item.
     * @param index - Its position.
     * @returns The row.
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
     * What goes in the list: a heading starts a group with the options after it;
     * the ones before the first heading are in none.
     *
     * @returns The groups and the loose options, in order.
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

    /**
     * A group named by its heading, which is its first row.
     *
     * @param heading - The row of the heading.
     * @returns The group.
     */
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
     * Makes an item the active one (none if it is not an option) and says so.
     *
     * @param index - The position of the item.
     * @param scroll - Whether to bring it into view (not for the mouse, which is over it).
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

    /** Brings the active option into view. */
    #scrollToActive(): void {
        this.#options[this.#activeIndex]?.scrollIntoView?.({
            block: 'nearest',
        });
    }

    /** Tells whoever listens which item is active, with `activechange`. */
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
     * Picks an item, unless it is disabled or a heading, and says so with
     * `itemselect`. The list stays as it is.
     *
     * @param index - The position of the item.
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

    /**
     * The position of the option an event came from.
     *
     * @param target - The target of the event.
     * @returns The position, or `-1` if it is not in an option.
     */
    #indexOfOption(target: EventTarget | null): number {
        const option =
            target instanceof Element ? target.closest(`.${css.option}`) : null;
        return option ? this.#options.indexOf(option as HTMLElement) : -1;
    }

    /**
     * A click on an option picks it.
     *
     * @param event - The click.
     */
    #onClick = (event: MouseEvent): void => {
        this.#select(this.#indexOfOption(event.target));
    };

    /**
     * The mouse makes the item under it the active one. Browsers repeat the last
     * mouse move after a scroll (the keys scroll the list): with no change of
     * place it is not the user.
     *
     * @param event - The mouse move.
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

    /** Shows the list when it is open and has items or a message, and hides it otherwise. */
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

    /** Takes the host out of the top layer. */
    #hidePopover(): void {
        if (!this.#popoverOpen) return;
        this.#popoverOpen = false;
        if (this.isConnected) this.hidePopover();
    }

    /**
     * Puts the list under the anchor, as wide as it is, or above it if `flip` is
     * on and it does not fit under but does fit above. The height is measured
     * under the anchor at the final width, as the text wraps to it.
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

    /** While the list is shown, follows the anchor: its size, scrolling (the page or a panel it is in) and window resizes. */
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

    /** Stops following the anchor. */
    #stopTracking(): void {
        this.#tracking?.abort();
        this.#tracking = null;
    }
}

/** Registers the dropdown as a custom element. */
customElements.define(Dropdown.tagName, Dropdown);

export { Dropdown };
