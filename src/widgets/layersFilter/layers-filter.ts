import './layers-filter.css';
import * as LayersFilterConstants from './layers-filter.constants';
import type {
    LayersFilterChangeDetail,
    LayersFilterElements,
    LayersFilterItem,
    LayersFilterItemChangeDetail,
    LayersFilterRange,
    LayersFilterTexts,
} from './layers-filter.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Select } from '@/ui/combobox';
import type { SelectValueChangeDetail } from '@/ui/combobox';
import { Slider } from '@/ui/slider';
import { clamp } from '@/utils/core';

const { DEFAULT_TEXTS, ICONS } = LayersFilterConstants;
const css = LayersFilterConstants.CSS_CLASSES;

/**
 * A filter by a number: the user picks an item (a layer, say), sets a range on
 * a slider or in two number fields and presses Apply, and the filter says the
 * range in `filterchange`. What is filtered, and how, is the page's business:
 * the filter knows nothing of the map. Each item keeps its own filter, and the
 * items that are filtered are listed under the buttons, each with a × that
 * removes its filter. It does not position itself: place it with CSS or add it
 * to a container, such as a panel.
 *
 * ```typescript
 * const filter = new LayersFilter();
 * filter.items = [
 *     { id: 'stations', label: 'Stations', min: -40, max: 40, unit: '°C', colors },
 * ];
 * filter.addEventListener('filterchange', (event) => {
 *     const { id, filter: range } = (event as CustomEvent<LayersFilterChangeDetail>).detail;
 *     map.filter(id, range); // `null` for no filter
 * });
 * container.append(filter);
 * ```
 *
 * - `items` property: what can be filtered. No item is picked at the start:
 *   there is no slider until one is.
 * - Picking an item shows the range it is filtered by, or the whole range of
 *   its number (with its colours on the track) if it is not filtered. An item
 *   with `thumbs: 'upper'` (or `'lower'`) has one thumb: it keeps what is up to
 *   (or from) the thumb, and the range it says is from `min` (or up to `max`).
 * - Apply keeps the range of the slider: `filterchange` with `{ id, filter }`.
 *   Reset, and the × of the list, remove the filter of an item: `filterchange`
 *   with `filter: null`. Reset also puts the slider at the whole range.
 * - `itemchange` event (bubbles): the user picked another item, `{ id }`.
 * - `setFilter(id, range)`: the page says which range an item is filtered by now
 *   (`null` for none), as when something else filtered it: the list and the
 *   slider show it. It dispatches nothing.
 * - `setDisabled(id, disabled)`: an item that cannot be filtered now (its layer
 *   is hidden, say). It can be picked, but the slider and the buttons are off.
 *   The page says why in the `notice` slot.
 * - `pick(id)`: picks an item as the user does, or none for `null`. It
 *   dispatches nothing. `picked` is the `id` of the item that is picked.
 * - `texts` property: what the filter says, in English by default. Set it to
 *   translate it (a text you leave out keeps its default).
 * - Slots: what has `slot="notice"` goes between the field and the slider, and
 *   the rest goes at the end.
 *
 * CSS variables: the ones of the `Select` and of the `Slider` work on the host.
 * The line of each filter that is applied has the class
 * `layers-filter__active-item`.
 */
class LayersFilter extends WebComponent<LayersFilterElements> {
    static readonly tagName: string = LayersFilterConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** What can be filtered. */
    #items: readonly LayersFilterItem[] = [];

    /** The item that is picked, one of `#items`. */
    #picked: LayersFilterItem | null = null;

    /** The range each item is filtered by, by `id`. An item that is not filtered is not here. */
    #filters = new Map<string, LayersFilterRange>();

    /** The `id` of the items that cannot be filtered now. */
    #disabled = new Set<string>();

    /** What the filter says. */
    #texts: LayersFilterTexts = DEFAULT_TEXTS;

    /** What can be filtered. No item is picked until the user, or `pick()`, picks one. */
    get items(): readonly LayersFilterItem[] {
        return this.#items;
    }

    /**
     * @param items - The items. The one that is picked stays picked if it is
     * still among them; the filters of the items that are gone are not listed.
     */
    set items(items: readonly LayersFilterItem[]) {
        this.#items = [...items];
        if (this.rendered) this.#showItems();
    }

    /** The `id` of the item that is picked, or `null` for none. */
    get picked(): string | null {
        return this.#picked?.id ?? null;
    }

    /** What the filter says: the texts of the page, and the default for the rest. */
    get texts(): LayersFilterTexts {
        return this.#texts;
    }

    /** @param texts - The texts to change; the ones left out keep their default. */
    set texts(texts: Partial<LayersFilterTexts>) {
        this.#texts = { ...DEFAULT_TEXTS, ...texts };
        if (this.rendered) this.#syncTexts();
    }

    /**
     * Picks an item as the user does, or none. It dispatches nothing. It waits
     * for the filter to be rendered, and ignores an `id` that is not an item.
     *
     * @param id - The `id` of the item, or `null` for none.
     */
    pick(id: string | null): void {
        this.whenRendered(() => {
            if (id === null) {
                this.#pick(null);
                return;
            }
            const item = this.#items.find((each) => each.id === id);
            if (item) this.#pick(item);
        });
    }

    /**
     * Says which range an item is filtered by, as when something else filtered
     * it: the list and, if it is the picked item, the slider show it. It
     * dispatches nothing.
     *
     * @param id - The `id` of the item.
     * @param filter - The range, or `null` for no filter.
     */
    setFilter(id: string, filter: LayersFilterRange | null): void {
        if (filter) this.#filters.set(id, { ...filter });
        else this.#filters.delete(id);
        if (!this.rendered) return;

        this.#showActive();
        if (this.#picked?.id === id) this.#showRange(this.#picked);
    }

    /**
     * Turns off the slider, the numbers and the buttons of an item that cannot
     * be filtered now, or back on. It matters while that item is the picked one.
     *
     * @param id - The `id` of the item.
     * @param disabled - `true` when it cannot be filtered.
     */
    setDisabled(id: string, disabled: boolean): void {
        if (disabled) this.#disabled.add(id);
        else this.#disabled.delete(id);
        if (this.rendered && this.#picked?.id === id) this.#syncDisabled();
    }

    /** Listens to the field, the slider, the numbers and the buttons, and shows the texts and the items. */
    afterRender(): void {
        const { select, slider, lowerInput, upperInput, apply, reset } =
            this.elems;

        select.itemLabel = (item) => item.label;
        select.addEventListener('valuechange', this.#onItemPick);
        slider.addEventListener('valuechange', this.#onSliderChange);
        for (const input of [lowerInput, upperInput]) {
            input.addEventListener('keydown', this.#onNumberKeydown);
            input.addEventListener('blur', this.#onNumberCommit);
        }
        apply.addEventListener('click', this.#onApplyClick);
        reset.addEventListener('click', this.#onResetClick);

        this.#syncTexts();
        this.#showItems();
    }

    /** @returns The markup: the field, the `notice` slot, the controls, the list and the default slot. */
    html(): string {
        const { tagName: select } = Select;
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            <${select} class="${css.select}" data-elem="select"></${select}>

            <div data-slot="notice"></div>

            <div class="${css.controls}" data-elem="controls">
                <${slider} thumbs="both" data-elem="slider"></${slider}>
                <div class="${css.inputs}">
                    <label class="${css.inputGroup}" data-elem="lowerGroup">
                        <span class="${css.inputLabel}" data-elem="lowerLabel"></span>
                        <input type="number" class="${css.input}" data-elem="lowerInput" />
                    </label>
                    <label class="${css.inputGroup}" data-elem="upperGroup">
                        <span class="${css.inputLabel}" data-elem="upperLabel"></span>
                        <input type="number" class="${css.input}" data-elem="upperInput" />
                    </label>
                </div>
                <div class="${css.buttons}">
                    <${button} icon="${ICONS.apply}" data-elem="apply"></${button}>
                    <${button} icon="${ICONS.reset}" data-elem="reset"></${button}>
                </div>
            </div>

            <section class="${css.active}" data-elem="active">
                <h3 data-elem="heading"></h3>
                <ul data-elem="list"></ul>
            </section>

            <div data-slot></div>
        `;
    }

    /** The texts of the field, the buttons, the numbers and the list. */
    #syncTexts(): void {
        const { select, apply, reset, heading, lowerInput, upperInput } =
            this.elems;
        const texts = this.#texts;

        select.label = texts.itemLabel;
        select.placeholder = texts.itemPlaceholder;
        apply.text = texts.apply;
        reset.text = texts.reset;
        heading.textContent = texts.activeHeading;
        lowerInput.title = texts.lowerInputTitle;
        upperInput.title = texts.upperInputTitle;

        if (this.#picked) this.#showRange(this.#picked);
        this.#showActive();
    }

    /** Gives the field its items, keeps picked the one that is still there, and lists the filters. */
    #showItems(): void {
        const stillThere = this.#items.find(
            ({ id }) => id === this.#picked?.id
        );

        this.elems.select.items = this.#items;
        this.#pick(stillThere ?? null);
        this.#showActive();
    }

    /**
     * Makes an item the one that the slider and the buttons are for, or none:
     * without one, there is no slider and no buttons.
     *
     * @param item - The item, or `null` for none.
     */
    #pick(item: LayersFilterItem | null): void {
        const { select, controls } = this.elems;

        this.#picked = item;
        select.value = item ?? undefined;
        controls.hidden = !item;
        this.#syncDisabled();
        if (item) this.#showRange(item);
    }

    /** An item that cannot be filtered now has the slider, the numbers and the buttons off. */
    #syncDisabled(): void {
        const { slider, lowerInput, upperInput, apply, reset } = this.elems;
        const id = this.#picked?.id;
        const off = id !== undefined && this.#disabled.has(id);

        for (const control of [slider, lowerInput, upperInput, apply, reset]) {
            control.disabled = off;
        }
    }

    /**
     * Sets the slider for an item: the range it is filtered by, or the whole
     * range of its number, with its colours on the track.
     *
     * @param item - The item.
     */
    #showRange(item: LayersFilterItem): void {
        const { min, max, step = 1, unit, colors, thumbs = 'both' } = item;
        const { lower, upper } = this.#filters.get(item.id) ?? {
            lower: min,
            upper: max,
        };
        const { lowerLabel, upperLabel } = this.#texts;

        this.elems.slider.configure({
            min,
            max,
            step,
            thumbs,
            lowerValue: lower,
            upperValue: upper,
            colors: colors ?? [],
            lowerLabel: lowerLabel(unit),
            upperLabel: upperLabel(unit),
        });
        this.elems.lowerLabel.textContent = lowerLabel(unit);
        this.elems.upperLabel.textContent = upperLabel(unit);
        this.#syncInputs();
    }

    /**
     * The numbers are where the thumbs are, with the range the thumbs can
     * reach. The number of a thumb that the slider does not have is not shown.
     */
    #syncInputs(): void {
        const { slider, lowerInput, upperInput, lowerGroup, upperGroup } =
            this.elems;
        const { min, max, step, lowerValue, upperValue, thumbs } = slider;

        lowerGroup.hidden = thumbs === 'upper';
        upperGroup.hidden = thumbs === 'lower';

        for (const [input, value] of [
            [lowerInput, lowerValue],
            [upperInput, upperValue],
        ] as const) {
            input.min = String(min);
            input.max = String(max);
            input.step = String(step);
            input.value = String(value);
        }
    }

    /** The items that are filtered, each with the range and a button to remove its filter. */
    #showActive(): void {
        const { active, list } = this.elems;

        const lines = [...this.#filters].flatMap(([id, filter]) => {
            const item = this.#items.find((each) => each.id === id);
            return item ? [this.#buildActive(item, filter)] : [];
        });

        list.replaceChildren(...lines);
        active.hidden = lines.length === 0;
    }

    /**
     * One line of the list of the filtered items.
     *
     * @param item - The item.
     * @param range - The range it is filtered by.
     * @returns The line: the item and its range, and a button that removes the filter.
     */
    #buildActive(
        item: LayersFilterItem,
        { lower, upper }: LayersFilterRange
    ): HTMLLIElement {
        const texts = this.#texts;

        const text = document.createElement('span');
        text.className = css.activeText;
        text.textContent = `${item.label}: ${texts.range(lower, upper, item.unit)}`;

        const remove = new Button().configure({
            icon: ICONS.remove,
            title: texts.removeTitle(item.label),
        });
        remove.addEventListener('click', () => this.#remove(item.id));

        const line = document.createElement('li');
        line.className = css.activeItem;
        line.append(text, remove);
        return line;
    }

    /** Filters the picked item by the range of the slider, and says so with `filterchange`. */
    #apply(): void {
        const item = this.#picked;
        if (!item) return;

        const { lowerValue: lower, upperValue: upper } = this.elems.slider;
        this.#filters.set(item.id, { lower, upper });
        this.#showActive();
        this.#dispatchFilterChange(item.id, { lower, upper });
    }

    /**
     * Takes the filter off an item: the slider, if it is the picked one, is the
     * whole range. It says so with `filterchange` only if the item was filtered.
     *
     * @param id - The `id` of the item.
     */
    #remove(id: string): void {
        const wasFiltered = this.#filters.delete(id);

        this.#showActive();
        if (this.#picked?.id === id) this.#showRange(this.#picked);
        if (wasFiltered) this.#dispatchFilterChange(id, null);
    }

    /**
     * Tells the page that an item is filtered, or not any more.
     *
     * @param id - The `id` of the item.
     * @param filter - The range it is filtered by, or `null` for none.
     */
    #dispatchFilterChange(id: string, filter: LayersFilterRange | null): void {
        this.dispatchEvent(
            new CustomEvent<LayersFilterChangeDetail>(
                LayersFilterConstants.FILTER_CHANGE_EVENT,
                {
                    detail: { id, filter },
                    bubbles: true,
                }
            )
        );
    }

    /**
     * The user picked an item: it is shown, and `itemchange` says so.
     *
     * @param event - The `valuechange` of the field.
     */
    #onItemPick = (event: Event): void => {
        event.stopPropagation();
        const { value } = (
            event as CustomEvent<SelectValueChangeDetail<LayersFilterItem>>
        ).detail;

        this.#pick(value);
        this.dispatchEvent(
            new CustomEvent<LayersFilterItemChangeDetail>(
                LayersFilterConstants.ITEM_CHANGE_EVENT,
                { detail: { id: value.id }, bubbles: true }
            )
        );
    };

    /** The user moved a thumb: the numbers follow. */
    #onSliderChange = (): void => {
        this.#syncInputs();
    };

    /**
     * Enter takes the number of a field, and leaves the field.
     *
     * @param event - The key.
     */
    #onNumberKeydown = (event: KeyboardEvent): void => {
        if (event.key !== 'Enter') return;

        event.preventDefault();
        this.#onNumberCommit(event);
        (event.currentTarget as HTMLInputElement).blur();
    };

    /**
     * The number of a field moves its thumb, as far as the range and the other
     * thumb let it. One that is not a number goes back to where the thumb is.
     *
     * @param event - The `blur` of a field, or the Enter that leaves it.
     */
    #onNumberCommit = (event: Event): void => {
        const { slider, lowerInput } = this.elems;
        const input = event.currentTarget as HTMLInputElement;
        const { valueAsNumber } = input;

        if (Number.isFinite(valueAsNumber)) {
            if (input === lowerInput) {
                slider.lowerValue = clamp(
                    valueAsNumber,
                    slider.min,
                    slider.upperValue
                );
            } else {
                slider.upperValue = clamp(
                    valueAsNumber,
                    slider.lowerValue,
                    slider.max
                );
            }
        }
        this.#syncInputs();
    };

    /** The user pressed Apply. */
    #onApplyClick = (): void => {
        this.#apply();
    };

    /** The user pressed Reset: the picked item is not filtered. */
    #onResetClick = (): void => {
        if (this.#picked) this.#remove(this.#picked.id);
    };
}

/** Registers the filter as a custom element. */
customElements.define(LayersFilter.tagName, LayersFilter);

export { LayersFilter };
