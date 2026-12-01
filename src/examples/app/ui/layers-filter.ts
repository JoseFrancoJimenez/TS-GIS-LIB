import './layers-filter.css';
import { ICONS, TEXTS } from './layers-filter.constants';
import { AppState } from '../state';
import type { State } from '../state';
import type { LayerConfig, VectorLayerConfig } from '../config';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Select } from '@/ui/select';
import type { SelectValueChangeDetail } from '@/ui/select';
import { Slider } from '@/ui/slider';
import { buildGradient } from '@/utils/core';

interface LayersFilterElements extends ElemsRecord {
    select: Select<VectorLayerConfig>;
    slider: Slider;
    apply: Button;
    reset: Button;
}

/** What the filter reads of a feature: the number it is filtered by. */
type Feature = { get(name: string): unknown };

const isPoints = (layer: LayerConfig): layer is VectorLayerConfig =>
    layer.type === 'vector';

/**
 * The filter of the layers of points of the app: the user picks a layer, sets a
 * range on a slider (of the number the layer is drawn by) and presses Apply, and
 * the points of that layer with a number outside the range are hidden. It does
 * not touch the map: it tells the state (`updateFilter()`) and whoever draws the
 * layers does what it says.
 *
 * - Picking another layer resets the filter of the one that was picked, sets the
 *   slider to the range of the new one (with its colours on the track) and
 *   applies it, which is the whole range: nothing is hidden but the points that
 *   have no number.
 * - Apply filters the layer to the range that the slider has now.
 * - Reset puts the slider at the whole range and shows all the points again.
 *
 * It is a `WebComponent` that the page connects to the state with `connect()`,
 * once, as it makes it. The layers have to be in the state
 * (`initializeLayers()`) already. It is only for this app, so it is not in the
 * library: it is made of the library's `Select`, `Slider` and `Button`.
 */
class LayersFilter extends WebComponent<LayersFilterElements> {
    static readonly tagName: string = 'layers-filter';
    static readonly rootClass: RootClasses = 'layers-filter';

    #state: State = AppState;
    /** The layer the select has picked, which the slider is for. */
    #layer: VectorLayerConfig | null = null;

    /** Offers the layers of points of the state, and starts with the first one. */
    connect(state: State = AppState): void {
        this.#state = state;

        this.whenRendered(() => {
            const layers = [...state.getLayers().values()].filter(isPoints);

            this.elems.select.items = layers;
            this.#pick(layers[0] ?? null);
        });
    }

    /** Names the layers by their label and wires the select, the slider and the buttons. */
    afterRender(): void {
        const { select, apply, reset } = this.elems;

        select.itemLabel = (layer) => layer.label;
        select.addEventListener('valuechange', this.#onLayerChange);
        apply.addEventListener('click', this.#onApplyClick);
        reset.addEventListener('click', this.#onResetClick);
        apply.disabled = true;
        reset.disabled = true;
    }

    html(): string {
        const { tagName: select } = Select;
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            <${select} class="layers-filter__select" label="${TEXTS.layerLabel}" data-elem="select"></${select}>
            <${slider} data-elem="slider"></${slider}>

            <details class="layers-filter__details">
                <summary>${TEXTS.details}</summary>
                <ul>
                    ${TEXTS.help.map((line) => `<li>${line}</li>`).join('')}
                </ul>
            </details>

            <div class="layers-filter__buttons">
                <${button} text="${TEXTS.apply}" icon="${ICONS.apply}" data-elem="apply"></${button}>
                <${button} text="${TEXTS.reset}" icon="${ICONS.reset}" data-elem="reset"></${button}>
            </div>
        `;
    }

    /** Makes a layer the one that is filtered: the select shows it and the slider has its range. */
    #pick(layer: VectorLayerConfig | null): void {
        const { select, apply, reset } = this.elems;

        this.#layer = layer;
        select.value = layer ?? undefined;
        apply.disabled = !layer;
        reset.disabled = !layer;
        if (layer) this.#showRange(layer);
    }

    /** The slider is the whole range of the number the layer is drawn by, with its colours. */
    #showRange(layer: VectorLayerConfig): void {
        const { min, max, step = 1, unit, colors } = layer.variable;

        this.elems.slider.configure({
            min,
            max,
            step,
            lowerValue: min,
            upperValue: max,
            gradient: buildGradient(colors, min, max),
            lowerLabel: TEXTS.lowerLabel(unit),
            upperLabel: TEXTS.upperLabel(unit),
        });
    }

    /** Tells the state to keep the points whose number is in the range of the slider. */
    #apply(): void {
        const layer = this.#layer;
        if (!layer) return;

        const { id } = layer.variable;
        const { lowerValue, upperValue } = this.elems.slider;
        const filterFn = (feature: object): boolean => {
            const value = (feature as Feature).get(id);
            return (
                typeof value === 'number' &&
                value >= lowerValue &&
                value <= upperValue
            );
        };

        this.#state.updateFilter({ layerId: layer.id, filterFn });
    }

    #onLayerChange = (event: Event): void => {
        const { value } = (
            event as CustomEvent<SelectValueChangeDetail<VectorLayerConfig>>
        ).detail;
        const previous = this.#layer;

        // The layer that was picked is left as it was: with all its points.
        if (previous) {
            this.#state.updateFilter({ layerId: previous.id, reset: true });
        }
        this.#pick(value);
        this.#apply();
    };

    #onApplyClick = (): void => {
        this.#apply();
    };

    #onResetClick = (): void => {
        const layer = this.#layer;
        if (!layer) return;

        this.#showRange(layer);
        this.#state.updateFilter({ layerId: layer.id, reset: true });
    };
}

customElements.define(LayersFilter.tagName, LayersFilter);

export { LayersFilter };
