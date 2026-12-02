import './layers-filter.css';
import { ICONS, TEXTS, TOC_REQUEST_EVENT } from './layers-filter.constants';
import { AppState } from '../../state';
import type {
    FilterParams,
    LayerFilter,
    LayerParams,
    State,
} from '../../state';
import type { LayerConfig, VectorLayerConfig } from '../../config';
import type { LayersFilterElements } from './layers-filter.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import { Button } from '@/ui/buttons';
import { Select } from '@/ui/combobox';
import type { SelectValueChangeDetail } from '@/ui/combobox';
import { Slider } from '@/ui/slider';
import { buildGradient } from '@/utils/core';

const isPoints = (layer: LayerConfig): layer is VectorLayerConfig =>
    layer.type === 'vector';

/**
 * The filter of the layers of points of the app: the user picks a layer, sets a
 * range on a slider (of the number the layer is drawn by) and presses Apply, and
 * the points of that layer with a number outside the range are hidden. It does
 * not touch the map: it tells the state (`updateFilter()`) and whoever draws the
 * layers does what it says. How each layer is filtered is in the state, so the
 * filter shows what is there (the filters that were applied before it was made,
 * or by anything else) and follows it.
 *
 * - No layer is picked at the start (the field says so): there is no slider
 *   until one is.
 * - Picking a layer puts the slider at the range that layer is filtered by now,
 *   or at the whole range of its number (with its colours on the track) if it is
 *   not filtered. What was on the slider and not applied is not kept.
 * - The table of contents is the only control of what is visible: picking a
 *   layer does not turn it on. A layer that is hidden can be picked, but there is
 *   nothing to filter: a notice asks for it to be turned on in the table of
 *   contents, and the slider and the buttons are off until it is (and off again if
 *   it is turned off). The filters that were applied stay as they are.
 * - Every layer keeps its own filter, in the state: choosing another layer leaves
 *   the filter of the one that was picked as it is. The layers that are filtered are listed
 *   under the buttons, each with a button to remove its filter, which works
 *   whether the layer is visible or not.
 * - Apply filters the layer to the range that the slider has now.
 * - Reset removes the filter of the layer that is picked and puts the slider at
 *   the whole range.
 *
 * - `showLayer(id)` picks a layer, as if the user had: the page does it to show
 *   the filter of a layer.
 * - `tocrequest` event (bubbles): the user pressed the button of the notice, which
 *   asks to see the table of contents. The filter does not know where the table
 *   of contents is: the page opens it.
 *
 * It follows the state while it is in the page: it shows what the state says
 * when it is connected, and stops listening when it leaves. The state is the one
 * of the app (`AppState`) unless the page gives another, before the filter is in
 * the page. The layers have to be in it (`initializeLayers()`) already. It is
 * only for this app, so it is not in the library: it is made of the library's
 * `Select`, `Slider` and `Button`.
 */
class LayersFilter extends WebComponent<LayersFilterElements> {
    static readonly tagName: string = 'layers-filter';
    static readonly rootClass: RootClasses = 'layers-filter';

    /** The state it shows and tells. Set it before the filter is in the page. */
    state: State = AppState;

    #subscriptions: Subscription[] = [];
    #layers: VectorLayerConfig[] = [];
    /** The layer the select has picked, which the slider is for. */
    #layer: VectorLayerConfig | null = null;

    /** Offers the layers of points of the state, and follows the state. None is picked yet. */
    override connectedCallback(): void {
        const connectedBefore = this.rendered;

        // Before it renders: a layer that was asked to be shown is picked as it does.
        this.#layers = [...this.state.getLayers().values()].filter(isPoints);
        super.connectedCallback();

        // Connected again, the layers are new objects and nothing is picked.
        this.elems.select.items = this.#layers;
        if (connectedBefore) this.#pick(null);
        this.#showActive();

        this.#subscriptions = [
            this.state.on(
                'layerVisibilityChanged',
                this.#onLayerVisibilityChanged
            ),
            this.state.on('filterChanged', this.#onFilterChanged),
        ];
    }

    /** It has no use for what the state says once it is out of the page. */
    disconnectedCallback(): void {
        this.#subscriptions.forEach((subscription) => subscription.remove());
        this.#subscriptions = [];
    }

    /** Picks a layer, as the user does, to show its filter. It ignores a layer that is not one of points. */
    showLayer(layerId: string): void {
        this.whenRendered(() => {
            const layer = this.#layers.find(({ id }) => id === layerId);
            if (layer) this.#pick(layer);
        });
    }

    /** Names the layers by their label and wires the select and the buttons. */
    afterRender(): void {
        const { select, apply, reset, openToc } = this.elems;

        select.itemLabel = (layer) => layer.label;
        select.addEventListener('valuechange', this.#onLayerChange);
        apply.addEventListener('click', this.#onApplyClick);
        reset.addEventListener('click', this.#onResetClick);
        openToc.addEventListener('click', this.#onOpenTocClick);
        select.items = this.#layers;
        this.#pick(null);
        this.#showActive();
    }

    html(): string {
        const { tagName: select } = Select;
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            <${select} class="layers-filter__select" label="${TEXTS.layerLabel}" placeholder="${TEXTS.layerPlaceholder}" data-elem="select"></${select}>

            <div class="layers-filter__notice" data-elem="notice">
                <p role="status">${TEXTS.hiddenNotice}</p>
                <${button} class="layers-filter__open-toc" icon="${ICONS.toc}" title="${TEXTS.openToc}" data-elem="openToc"></${button}>
            </div>

            <fieldset class="layers-filter__controls" data-elem="controls">
                <${slider} data-elem="slider"></${slider}>

                <div class="layers-filter__buttons">
                    <${button} text="${TEXTS.apply}" icon="${ICONS.apply}" data-elem="apply"></${button}>
                    <${button} text="${TEXTS.reset}" icon="${ICONS.reset}" data-elem="reset"></${button}>
                </div>
            </fieldset>

            <section class="layers-filter__active" data-elem="active">
                <h3>${TEXTS.activeHeading}</h3>
                <ul data-elem="list"></ul>
            </section>

            <details class="layers-filter__details">
                <summary>${TEXTS.details}</summary>
                <ul>
                    ${TEXTS.help.map((line) => `<li>${line}</li>`).join('')}
                </ul>
            </details>
        `;
    }

    /**
     * Makes a layer the one that the slider and the buttons are for, or none:
     * without one, there is no slider and no buttons.
     */
    #pick(layer: VectorLayerConfig | null): void {
        const { select, controls } = this.elems;

        this.#layer = layer;
        select.value = layer ?? undefined;
        controls.hidden = !layer;
        if (layer) this.#showRange(layer);
        this.#syncVisibility();
    }

    /**
     * A layer that is hidden has nothing to filter: the notice says what to do
     * and the slider and the buttons are off, until the layer is on.
     */
    #syncVisibility(): void {
        const { notice, controls } = this.elems;
        const layer = this.#layer;
        const hidden =
            layer !== null && this.state.getLayer(layer.id).visible === false;

        notice.hidden = !hidden;
        controls.disabled = hidden;
    }

    /**
     * The slider is the range the layer is filtered by now, or the whole range
     * of the number it is drawn by, with its colours on the track.
     */
    #showRange(layer: VectorLayerConfig): void {
        const { min, max, step = 1, unit, colors } = layer.variable;
        const { lower, upper } = this.state.getFilter(layer.id) ?? {
            lower: min,
            upper: max,
        };

        this.elems.slider.configure({
            min,
            max,
            step,
            lowerValue: lower,
            upperValue: upper,
            gradient: buildGradient(colors, min, max),
            lowerLabel: TEXTS.lowerLabel(unit),
            upperLabel: TEXTS.upperLabel(unit),
        });
    }

    /** Tells the state to keep the points whose number is in the range of the slider. */
    #apply(): void {
        const layer = this.#layer;
        if (!layer) return;

        const { lowerValue: lower, upperValue: upper } = this.elems.slider;
        this.state.updateFilter({
            layerId: layer.id,
            filter: { lower, upper },
        });
    }

    /** Takes the filter off a layer: all its points are shown, and the slider, if it is the picked layer, is the whole range. */
    #remove(layerId: string): void {
        this.state.updateFilter({ layerId, filter: null });
        if (this.#layer?.id === layerId) this.#showRange(this.#layer);
    }

    /** The layers that are filtered, each with the range and a button to remove its filter. */
    #showActive(): void {
        const { active, list } = this.elems;

        const filters = [...this.state.getFilters()].flatMap(
            ([layerId, filter]) => {
                const layer = this.#layers.find(({ id }) => id === layerId);
                return layer ? [this.#buildActive(layer, filter)] : [];
            }
        );

        list.replaceChildren(...filters);
        active.hidden = filters.length === 0;
    }

    #buildActive(
        layer: VectorLayerConfig,
        { lower, upper }: LayerFilter
    ): HTMLLIElement {
        const text = document.createElement('span');
        text.className = 'layers-filter__active-text';
        text.textContent = `${layer.label}: ${TEXTS.range(lower, upper, layer.variable.unit)}`;

        const remove = new Button().configure({
            icon: ICONS.remove,
            title: TEXTS.removeTitle(layer.label),
        });
        remove.addEventListener('click', () => this.#remove(layer.id));

        const item = document.createElement('li');
        item.append(text, remove);
        return item;
    }

    /** The user picked a layer: its slider is the one that is on. */
    #onLayerChange = (event: Event): void => {
        const { value } = (
            event as CustomEvent<SelectValueChangeDetail<VectorLayerConfig>>
        ).detail;

        this.#pick(value);
    };

    /** The layer that is picked was turned on or off, in the table of contents or anywhere else. */
    #onLayerVisibilityChanged = ({ layerId }: LayerParams): void => {
        if (this.rendered && layerId === this.#layer?.id) {
            this.#syncVisibility();
        }
    };

    /**
     * A layer was filtered, or its filter was taken off, by this filter or by
     * anything else: the list shows it, and the slider too if it is the layer
     * that is picked.
     */
    #onFilterChanged = ({ layerId }: FilterParams): void => {
        if (!this.rendered) return;

        this.#showActive();
        if (this.#layer?.id === layerId) this.#showRange(this.#layer);
    };

    #onApplyClick = (): void => {
        this.#apply();
    };

    /** The user asked, in the notice, to see the table of contents. */
    #onOpenTocClick = (): void => {
        this.dispatchEvent(
            new CustomEvent(TOC_REQUEST_EVENT, { bubbles: true })
        );
    };

    #onResetClick = (): void => {
        if (this.#layer) this.#remove(this.#layer.id);
    };
}

customElements.define(LayersFilter.tagName, LayersFilter);

export { LayersFilter };
