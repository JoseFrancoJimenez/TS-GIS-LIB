import type { ComboboxElements } from './combobox.types';
import { WebComponent } from '@/components';
import { Dropdown } from '@/ui/dropdown';
import type { DropdownPredicate, DropdownRender } from '@/ui/dropdown';

/**
 * What a `Select` and a `Typeahead` have in common, and what ARIA calls a
 * combobox: a text field that controls a list, a `Dropdown` under it, which
 * shows the items to pick from. It is not a component of its own (it is not
 * registered): a subclass says where the items come from, what the value is
 * and how the user gets to the list. It does not position itself: place it
 * with CSS or add it to a container.
 *
 * What a subclass gives:
 * - `html()`, with the field (`data-elem="field"`) and the text input
 *   (`data-elem="input"`), and `observedAttributes` with `placeholder`, `label`,
 *   `disabled` and `flip`.
 * - `dropdownClass`: the class the list has, for the stylesheet of the field.
 * - `syncText()`: puts in the field the text of the value.
 * - `afterRender()`, calling `super`, to wire the input and to listen to the
 *   list (`dropdown`), and `syncAttributes()`, calling `super`, for what else
 *   the field does when `disabled` or any other attribute changes.
 *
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
 * - `placeholder` attribute: what the field shows with no text. `label`
 *   attribute: its accessible name, which a screen reader needs since the field
 *   does not have a visible label of its own. `disabled` attribute: it cannot
 *   be used.
 *
 * It is the text field that has the focus, with the list as its `aria-controls`
 * and the active item as its `aria-activedescendant`: `focus()` focuses it.
 */
abstract class Combobox<
    T = unknown,
    E extends ComboboxElements = ComboboxElements,
> extends WebComponent<E> {
    /** The list under the field. */
    protected readonly dropdown = new Dropdown<T>();

    /** The value needs the items (and their labels) to be there. */
    protected override readonly configureLast = ['value'];

    /** The class the list has in the stylesheet of the field. */
    protected abstract readonly dropdownClass: string;

    /** How an item is written as text. */
    #itemLabel: (item: T) => string = (item) => String(item);

    /** How the list draws an item, or `null` to draw its label. */
    #renderItem: DropdownRender<T> | null = null;

    /**
     * What the dropdown draws for an item: the page's `renderItem`, or the label.
     *
     * @param item - The item.
     * @returns A node or text.
     */
    #drawItem = (item: T): Node | string =>
        (this.#renderItem ?? this.#itemLabel)(item);

    constructor() {
        super();
        this.dropdown.renderItem = this.#drawItem;
    }

    /**
     * How an item is written as text: a function the page sets (by default the
     * item as a string, which only suits strings). The field shows it for the
     * value, and the list for each item, unless `renderItem` draws the list.
     */
    get itemLabel(): (item: T) => string {
        return this.#itemLabel;
    }

    /** @param itemLabel - How an item is written as text. */
    set itemLabel(itemLabel: (item: T) => string) {
        this.#itemLabel = itemLabel;
        // Both the field and the list (if it has no `renderItem`) use it.
        this.dropdown.renderItem = this.#drawItem;
        this.syncText();
    }

    /** How the list draws an item; `null` draws its `itemLabel`. */
    get renderItem(): DropdownRender<T> | null {
        return this.#renderItem;
    }

    /** @param render - How the list draws an item, or `null` to draw its `itemLabel`. */
    set renderItem(render: DropdownRender<T> | null) {
        this.#renderItem = render;
        this.dropdown.renderItem = this.#drawItem;
    }

    /** Which items are disabled: in the list, but not to be picked. */
    get isItemDisabled(): DropdownPredicate<T> {
        return this.dropdown.isItemDisabled;
    }

    set isItemDisabled(isDisabled: DropdownPredicate<T>) {
        this.dropdown.isItemDisabled = isDisabled;
    }

    /** Which items can be chosen: the others are not options. */
    get isItemSelectable(): DropdownPredicate<T> {
        return this.dropdown.isItemSelectable;
    }

    set isItemSelectable(isSelectable: DropdownPredicate<T>) {
        this.dropdown.isItemSelectable = isSelectable;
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

    /** Whether the field cannot be used. */
    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
    }

    /**
     * Focuses the field, once it is rendered.
     *
     * @param options - What the native `focus()` takes.
     */
    focus(options?: FocusOptions): void {
        this.whenRendered(() => this.elems.input.focus(options));
    }

    /** Puts the list under the whole field, as wide as it is, and names it. */
    afterRender(): void {
        const { field, input } = this.elems;

        this.dropdown.classList.add(this.dropdownClass);
        this.dropdown.anchor = field;
        field.append(this.dropdown);
        input.setAttribute('aria-controls', this.dropdown.listId);
    }

    /**
     * Every attribute it observes is synced the same way. It does nothing
     * before the field is rendered.
     *
     * @param _name - The attribute that changed (not used).
     * @param oldValue - What it was, or `null` if it was not there.
     * @param newValue - What it is, or `null` if it was taken off.
     */
    attributeChangedCallback(
        _name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;
        this.syncAttributes();
    }

    /** The text of the field. */
    protected abstract syncText(): void;

    /** The placeholder, the name, whether it can be used and the list's side. */
    protected syncAttributes(): void {
        const { input } = this.elems;

        input.placeholder = this.placeholder;
        if (this.label) input.setAttribute('aria-label', this.label);
        else input.removeAttribute('aria-label');
        this.dropdown.label = this.label;
        this.dropdown.flip = this.flip;

        input.disabled = this.disabled;
    }

    /**
     * Tells assistive technology whether the list is on the screen and which
     * item is active. The list is not on the screen if it has no items, even
     * if it is open.
     *
     * @returns Whether the list is on the screen.
     */
    protected syncAria(): boolean {
        if (!this.rendered) return false;

        const { input } = this.elems;
        const { open, items, activeId } = this.dropdown;
        const expanded = open && items.length > 0;
        input.setAttribute('aria-expanded', String(expanded));

        if (expanded && activeId) {
            input.setAttribute('aria-activedescendant', activeId);
        } else {
            input.removeAttribute('aria-activedescendant');
        }
        return expanded;
    }
}

export { Combobox };
