import './select.css';
import * as SelectConstants from './select.constants';
import type { SelectElements, SelectValueChangeDetail } from './select.types';
import type { RootClasses } from '@/components';
import { Combobox } from '../base/combobox';
import { ACTIVE_CHANGE_EVENT, ITEM_SELECT_EVENT } from '@/ui/dropdown';
import type { DropdownPredicate, DropdownSelectDetail } from '@/ui/dropdown';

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
 * - `itemLabel`, `renderItem`, `isItemDisabled`, `isItemSelectable`, `flip`,
 *   `placeholder` and `label` properties, and the `disabled` attribute: as in
 *   any combobox (see `Combobox`). A disabled select does not open.
 * - `valuechange` event (bubbles): the user picked another item, `{ value }` as
 *   detail. Picking the item that is already the value changes nothing and is
 *   not announced. The events of the dropdown inside stay inside.
 * - A click on the field, the arrow keys, Enter or Space open the list; the
 *   arrows move through it, Enter or Space pick, Escape (which then does not
 *   go on to whatever the select is in, a panel that closes with it) or leaving
 *   the field close it. A list with no items does not open.
 *
 * CSS variables on the host: `--select-width`, `--select-background`,
 * `--select-color`, `--select-border-color`, `--select-radius` and
 * `--select-padding` (of the field). The dropdown's own variables
 * (`--dropdown-*`) work on the host too.
 */
class Select<T = unknown> extends Combobox<T, SelectElements> {
    static readonly tagName: string = SelectConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the select follows: the ones of any combobox. */
    static get observedAttributes(): string[] {
        return [...SelectConstants.OBSERVED_ATTRIBUTES];
    }

    protected readonly dropdownClass = css.dropdown;

    /** The picked item. */
    #value: T | undefined;

    /** The items there are to pick from. */
    get items(): readonly T[] {
        return this.dropdown.items;
    }

    /**
     * @param items - The items. The value stays if it is still one of them.
     */
    set items(items: readonly T[]) {
        this.dropdown.items = items;
        this.#reconcile();
    }

    /** The picked item, if there is one. */
    get value(): T | undefined {
        return this.#value;
    }

    /**
     * @param value - The item to pick, or `undefined` for none. It is none too
     * if it is not one of the items, or it cannot be chosen. Dispatches nothing.
     */
    set value(value: T | undefined) {
        this.#value = value;
        this.#reconcile();
    }

    /** Which items can be chosen: the others are not options. */
    override get isItemSelectable(): DropdownPredicate<T> {
        return super.isItemSelectable;
    }

    /** @param isSelectable - Which items can be chosen; the value is none if it cannot. */
    override set isItemSelectable(isSelectable: DropdownPredicate<T>) {
        super.isItemSelectable = isSelectable;
        this.#reconcile();
    }

    /**
     * Adds an item, at the end or at `index` (counting from the end if it is
     * negative, as `splice` does).
     *
     * @param item - The item.
     * @param index - Where it goes. The end by default.
     */
    addItem(item: T, index = this.items.length): void {
        const items = [...this.items];
        items.splice(index, 0, item);
        this.items = items;
    }

    /**
     * Removes an item. If it was the value, there is no value any more, and
     * nothing is dispatched. Does nothing if it is not one of the items.
     *
     * @param item - The item to remove.
     */
    removeItem(item: T): void {
        const index = this.items.findIndex((other) => Object.is(other, item));
        if (index < 0) return;

        const items = [...this.items];
        items.splice(index, 1);
        this.items = items;
    }

    /** Wires the input and the list, and shows what the select has. */
    afterRender(): void {
        super.afterRender();
        const { input } = this.elems;

        input.addEventListener('click', this.#onClick);
        input.addEventListener('keydown', this.#onKeyDown);
        input.addEventListener('blur', this.#onBlur);
        this.dropdown.addEventListener(ITEM_SELECT_EVENT, this.#onItemSelect);
        this.dropdown.addEventListener(
            ACTIVE_CHANGE_EVENT,
            this.#onActiveChange
        );

        this.syncAttributes();
        this.syncText();
        this.#syncExpanded();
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

    /** Besides what any combobox syncs, a select that gets disabled closes its list. */
    protected override syncAttributes(): void {
        super.syncAttributes();
        if (this.disabled) this.#close();
    }

    /** The field shows the text of the value, or nothing. */
    protected syncText(): void {
        if (!this.rendered) return;
        this.elems.input.value =
            this.#value === undefined ? '' : this.itemLabel(this.#value);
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

        this.dropdown.value = this.#value;
        this.syncText();
        this.#syncExpanded();
    }

    /** Opens the list on the value, if there is one, unless there is nothing to open. */
    #open(): void {
        if (this.disabled || !this.items.length) return;

        const value = this.#value;
        this.dropdown.activeIndex =
            value === undefined
                ? -1
                : this.items.findIndex((item) => Object.is(item, value));
        this.dropdown.open = true;
        this.#syncExpanded();
    }

    /** Closes the list. */
    #close(): void {
        this.dropdown.open = false;
        this.#syncExpanded();
    }

    /** Tells assistive technology the state of the list, and marks the host while it is open. */
    #syncExpanded(): void {
        this.classList.toggle(css.open, this.syncAria());
    }

    /** A click on the field opens the list, or closes it if it is open. */
    #onClick = (): void => {
        if (this.dropdown.open) this.#close();
        else this.#open();
    };

    /** The field loses the focus: the list closes. */
    #onBlur = (): void => {
        this.#close();
    };

    /**
     * The arrows open the list and move through it; Enter and the space
     * open it, or pick the active item; Escape closes it.
     *
     * @param event - The key.
     */
    #onKeyDown = (event: KeyboardEvent): void => {
        if (this.disabled) return;
        const open = this.dropdown.open;

        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp':
                event.preventDefault();
                if (open)
                    this.dropdown.move(event.key === 'ArrowDown' ? 1 : -1);
                else this.#open();
                break;

            case 'Enter':
            case ' ':
                // Not a submit of the form it may be in.
                event.preventDefault();
                if (!open) this.#open();
                else if (this.dropdown.activeIndex >= 0) {
                    this.dropdown.selectActive();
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

    /**
     * The user picked an item (a click, or Enter on the active one): it is the
     * value, the list closes, and `valuechange` says so if the value changed.
     *
     * @param event - The `itemselect` of the list.
     */
    #onItemSelect = (event: Event): void => {
        event.stopPropagation();
        const { item } = (event as CustomEvent<DropdownSelectDetail<T>>).detail;

        const changed = !Object.is(item, this.#value);
        this.#value = item;
        this.syncText();
        this.#close();

        if (!changed) return;
        this.dispatchEvent(
            new CustomEvent<SelectValueChangeDetail<T>>(
                SelectConstants.VALUE_CHANGE_EVENT,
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
        this.#syncExpanded();
    };
}

/** Registers the select as a custom element. */
customElements.define(Select.tagName, Select);

export { Select };
