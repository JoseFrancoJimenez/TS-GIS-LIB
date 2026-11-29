import './select.css';
import * as SelectConstants from './select.constants';
import type { SelectElements, SelectValueChangeDetail } from './select.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Dropdown } from '@/ui/dropdown';
import type {
    DropdownPredicate,
    DropdownRender,
    DropdownSelectDetail,
} from '@/ui/dropdown';

const css = SelectConstants.CSS_CLASSES;

/**
 * Select component: a field that shows the item that was picked and opens a
 * list of the items there are to pick another. It is a text field that cannot
 * be typed in, and a `Dropdown` under it. It knows its items, and does not
 * filter them: a typeahead is what searches. It does not position itself:
 * place it with CSS or add it to a container.
 *
 * ```typescript
 * const select = new Select<Layer>();
 * select.label = 'Layer';
 * select.placeholder = 'Choose a layer';
 * select.itemLabel = (layer) => layer.name;
 * select.items = layers;
 * select.value = layers[0];
 * select.addEventListener('valuechange', (event) => {
 *     const { value } = (event as CustomEvent<SelectValueChangeDetail<Layer>>)
 *         .detail;
 *     map.show(value);
 * });
 * container.append(select);
 * ```
 *
 * - `items` property: the items, of any type. `addItem(item, index)` and
 *   `removeItem(item)` change them one at a time. An item is found by the item
 *   itself (`Object.is`), not by what is in it.
 * - `value` property: the picked item, `undefined` for none (the field shows
 *   the `placeholder`). It has to be one of the items: if it is not, or the
 *   item is removed, there is no value. Setting it does not dispatch anything.
 * - `itemLabel` property: the text of an item, a function (by default the item
 *   as text, which only suits strings). It is what the field shows for the
 *   value, and what the list shows when there is no `renderItem`.
 * - `renderItem` property: how the list draws an item, as in the `Dropdown`: a
 *   string or a node. The field shows the `itemLabel` anyway, because it is a
 *   text field. `null` (the default) draws the label.
 * - `isItemDisabled` property: which items are disabled, as in the `Dropdown`:
 *   they are in the list, dimmed, and the keys stop on them (a screen reader
 *   user finds them by moving), but they cannot be picked: Enter or a click on
 *   one does nothing and the list stays open.
 * - `isItemSelectable` property: which items are options at all, as in the
 *   `Dropdown`: the others are the headings of groups (the items that follow
 *   one, up to the next heading, are grouped under it for a screen reader),
 *   plain text that the keys skip. They are never the value.
 * - `flip` attribute (or property): whether the list may go above the field
 *   when it does not fit under it and does fit above, as in the `Dropdown`. Off
 *   by default: the list is always under the field.
 * - `placeholder` attribute: what the field shows with no value. `label`
 *   attribute: its accessible name, which a screen reader needs since the field
 *   does not have a visible label of its own. `disabled` attribute: it does not
 *   open.
 * - `valuechange` event (bubbles): the user picked another item, `{ value }` as
 *   detail. Picking the item that is already the value changes nothing and is
 *   not announced. The events of the dropdown inside stay inside.
 * - A click on the field, the arrow keys, Enter or Space open the list; the
 *   arrows move through it, Enter or Space pick, Escape (which then does not
 *   go on to whatever the select is in, a panel that closes with it) or leaving
 *   the field close it. A list with no items does not open.
 *
 * It is the text field that has the focus, with the list as its `aria-controls`
 * and the active item as its `aria-activedescendant`: `focus()` focuses it.
 *
 * CSS variables on the host: `--select-width`, `--select-background`,
 * `--select-color`, `--select-border-color`, `--select-radius` and
 * `--select-padding` (of the field). The dropdown's own variables
 * (`--dropdown-*`) work on the host too.
 */
class Select<T = unknown> extends WebComponent<SelectElements> {
    static readonly tagName: string = SelectConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...SelectConstants.OBSERVED_ATTRIBUTES];
    }

    #dropdown = new Dropdown<T>();
    #value: T | undefined;
    #itemLabel: (item: T) => string = (item) => String(item);
    #renderItem: DropdownRender<T> | null = null;
    /** What the dropdown draws: the page's `renderItem`, or the label. */
    #drawItem = (item: T): Node | string =>
        (this.#renderItem ?? this.#itemLabel)(item);

    constructor() {
        super();
        this.#dropdown.renderItem = this.#drawItem;
    }

    /** The items there are to pick from. */
    get items(): readonly T[] {
        return this.#dropdown.items;
    }

    set items(items: readonly T[]) {
        this.#dropdown.items = items;
        this.#reconcile();
    }

    /** The picked item, if there is one. */
    get value(): T | undefined {
        return this.#value;
    }

    set value(value: T | undefined) {
        this.#value = value;
        this.#reconcile();
    }

    /** The text of an item. */
    get itemLabel(): (item: T) => string {
        return this.#itemLabel;
    }

    set itemLabel(itemLabel: (item: T) => string) {
        this.#itemLabel = itemLabel;
        // Both the field and the list (if it has no `renderItem`) use it.
        this.#dropdown.renderItem = this.#drawItem;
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
        this.#reconcile();
    }

    /** Whether the list may go above the field when there is no room under it. */
    get flip(): boolean {
        return this.hasAttribute('flip');
    }

    set flip(flip: boolean) {
        this.toggleAttribute('flip', flip);
    }

    /** What the field shows with no value. */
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

    /**
     * Adds an item, at the end or at `index` (counting from the end if it is
     * negative, as `splice` does).
     */
    addItem(item: T, index = this.items.length): void {
        const items = [...this.items];
        items.splice(index, 0, item);
        this.items = items;
    }

    /**
     * Removes an item. If it was the value, there is no value any more, and
     * nothing is dispatched. Does nothing if it is not one of the items.
     */
    removeItem(item: T): void {
        const index = this.items.findIndex((other) => Object.is(other, item));
        if (index < 0) return;

        const items = [...this.items];
        items.splice(index, 1);
        this.items = items;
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

        input.addEventListener('click', this.#onClick);
        input.addEventListener('keydown', this.#onKeyDown);
        input.addEventListener('blur', () => this.#close());
        this.#dropdown.addEventListener('itemselect', this.#onItemSelect);
        this.#dropdown.addEventListener('activechange', this.#onActiveChange);

        this.#syncAttributes();
        this.#syncText();
        this.#syncExpanded();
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
     * A text field that cannot be typed in, with the arrow that says it opens.
     * The dropdown is added to the field when it renders.
     */
    html(): string {
        return `
            <div class="${css.field}" data-elem="field">
                <input class="${css.input}" type="text" readonly autocomplete="off" role="combobox" aria-haspopup="listbox" aria-expanded="false" data-elem="input" />
                <span class="${css.chevron}" aria-hidden="true"></span>
            </div>
        `;
    }

    /** The placeholder, the name, whether it can be used and the list's side. */
    #syncAttributes(): void {
        const { input } = this.elems;

        input.placeholder = this.placeholder;
        if (this.label) input.setAttribute('aria-label', this.label);
        else input.removeAttribute('aria-label');
        this.#dropdown.label = this.label;
        this.#dropdown.flip = this.flip;

        input.disabled = this.disabled;
        if (this.disabled) this.#close();
    }

    /** The field shows the text of the value, or nothing. */
    #syncText(): void {
        if (!this.rendered) return;
        this.elems.input.value =
            this.#value === undefined ? '' : this.#itemLabel(this.#value);
    }

    /**
     * The value has to be one of the items, and one that can be chosen: if it
     * is not (the items changed, an item was removed), there is none. Shows the
     * value in the field and in the list.
     */
    #reconcile(): void {
        const value = this.#value;
        if (
            value !== undefined &&
            (!this.items.some((item) => Object.is(item, value)) ||
                !this.isItemSelectable(value))
        ) {
            this.#value = undefined;
        }

        this.#dropdown.value = this.#value;
        this.#syncText();
        this.#syncExpanded();
    }

    /** Opens the list on the value, if there is one, unless there is nothing to open. */
    #open(): void {
        if (this.disabled || !this.items.length) return;

        const value = this.#value;
        this.#dropdown.activeIndex =
            value === undefined
                ? -1
                : this.items.findIndex((item) => Object.is(item, value));
        this.#dropdown.open = true;
        this.#syncExpanded();
    }

    #close(): void {
        this.#dropdown.open = false;
        this.#syncExpanded();
    }

    /**
     * Tells assistive technology whether the list is on the screen and which
     * item is active. The list is not on the screen if it has no items, even
     * if it is open.
     */
    #syncExpanded(): void {
        if (!this.rendered) return;

        const { input } = this.elems;
        const expanded = this.#dropdown.open && this.items.length > 0;
        input.setAttribute('aria-expanded', String(expanded));
        this.classList.toggle(css.open, expanded);

        if (expanded && this.#dropdown.activeId) {
            input.setAttribute(
                'aria-activedescendant',
                this.#dropdown.activeId
            );
        } else {
            input.removeAttribute('aria-activedescendant');
        }
    }

    #onClick = (): void => {
        if (this.#dropdown.open) this.#close();
        else this.#open();
    };

    #onKeyDown = (event: KeyboardEvent): void => {
        if (this.disabled) return;
        const open = this.#dropdown.open;

        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp':
                event.preventDefault();
                if (open)
                    this.#dropdown.move(event.key === 'ArrowDown' ? 1 : -1);
                else this.#open();
                break;

            case 'Enter':
            case ' ':
                // Not a submit of the form it may be in.
                event.preventDefault();
                if (!open) this.#open();
                else if (this.#dropdown.activeIndex >= 0) {
                    this.#dropdown.selectActive();
                } else this.#close();
                break;

            case 'Escape':
                if (!open) break;
                // What the select is in (a panel) is not closed by this Escape.
                event.preventDefault();
                event.stopPropagation();
                this.#close();
                break;
        }
    };

    /** The user picked an item (a click, or Enter on the active one). */
    #onItemSelect = (event: Event): void => {
        event.stopPropagation();
        const { item } = (event as CustomEvent<DropdownSelectDetail<T>>).detail;

        const changed = !Object.is(item, this.#value);
        this.#value = item;
        this.#syncText();
        this.#close();

        if (!changed) return;
        this.dispatchEvent(
            new CustomEvent<SelectValueChangeDetail<T>>(
                SelectConstants.VALUE_CHANGE_EVENT,
                { detail: { value: item }, bubbles: true }
            )
        );
    };

    #onActiveChange = (event: Event): void => {
        event.stopPropagation();
        this.#syncExpanded();
    };
}

/** Registers the select as a custom element. */
customElements.define(Select.tagName, Select);

export { Select };
