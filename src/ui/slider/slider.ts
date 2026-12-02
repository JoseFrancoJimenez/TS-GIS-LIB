import './slider.css';
import * as SliderConstants from './slider.constants';
import type {
    SliderBound,
    SliderElements,
    SliderValueChangeDetail,
} from './slider.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { clamp } from '@/utils/core';

const { DEFAULTS, RESET_ICON, VALUE_ATTRIBUTES, VALUE_CHANGE_EVENT } =
    SliderConstants;
const css = SliderConstants.CSS_CLASSES;

/**
 * Slider component: a range with two thumbs, a lower and an upper one, over a
 * track. Under it, a number field for each thumb and a button that puts both at
 * the ends again.
 *
 * Both thumbs are native `<input type="range">`, so the keyboard, the focus and
 * the screen reader are the browser's. The thumb the user used last is above the
 * other, so that two thumbs at the same place can be told apart. A click on the
 * track moves that thumb there. A number field is applied with Enter or when it
 * loses the focus; one that is empty or not a number goes back to what it was.
 * A thumb never goes past the other.
 *
 * The attributes hold the state, and the user's changes follow them: the
 * `lower-value` and `upper-value` attributes say where the thumbs are, and
 * change as the user moves them.
 *
 * - `min`, `max` and `step` attributes (or properties): the range and what a
 *   step is. 0 to 100 by 1 by default. `max` is never below `min`.
 * - `lower-value` and `upper-value` (`lowerValue` and `upperValue`): where the
 *   thumbs are. They start at the ends of the range, and are always inside it.
 * - `hide-inputs` (`hideInputs`): leaves out the number fields.
 * - `gradient`: a CSS gradient for the track, such as one made with
 *   `buildGradient()` from the colours of a legend.
 * - `lower-label`, `upper-label`, `lower-input-title`, `upper-input-title`,
 *   `reset-label` and `reset-title` (the properties are in camel case): the
 *   texts of the slider, which are also the names of its parts for assistive
 *   technology. They are in English by default: set them to translate them.
 * - `reset()` puts the thumbs at the ends of the range. Like setting a value, it
 *   does not dispatch `valuechange`.
 * - `valuechange` event: the user moved a thumb, applied a number or pressed
 *   the reset button, and a thumb really moved. `detail` is `{ lower, upper }`.
 *
 * ```typescript
 * const slider = new Slider().configure({ min: 600, max: 960, step: 1 });
 * slider.addEventListener('valuechange', (event) => {
 *     const { lower, upper } = (event as CustomEvent<SliderValueChangeDetail>).detail;
 * });
 * ```
 *
 * CSS variables on the host: `--slider-track-color`, `--slider-track-height`
 * and `--slider-thumb-size`, and `--slider-gradient` (the gradient attribute
 * sets it). The reset button is styled with the `--button-component-*` ones.
 * The button needs Font Awesome, as the panel's close button does.
 */
class Slider extends WebComponent<SliderElements> {
    static readonly tagName: string = SliderConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...SliderConstants.OBSERVED_ATTRIBUTES];
    }

    /** The thumb the user used last, which is above the other. */
    #activeBound: SliderBound = 'lower';

    /** The least value of the range. */
    get min(): number {
        return this.#number('min', DEFAULTS.min);
    }

    set min(value: number) {
        this.setAttribute('min', String(value));
    }

    /** The greatest value of the range, never below `min`. */
    get max(): number {
        return Math.max(this.#number('max', DEFAULTS.max), this.min);
    }

    set max(value: number) {
        this.setAttribute('max', String(value));
    }

    /** What a step of the thumbs is, above zero. */
    get step(): number {
        const step = this.#number('step', DEFAULTS.step);
        return step > 0 ? step : DEFAULTS.step;
    }

    set step(value: number) {
        this.setAttribute('step', String(value));
    }

    /** Where the lower thumb is: in the range, and not past the upper one. */
    get lowerValue(): number {
        const value = this.#number('lower-value', this.min);
        return clamp(value, this.min, this.upperValue);
    }

    set lowerValue(value: number) {
        this.setAttribute('lower-value', String(value));
    }

    /** Where the upper thumb is: in the range. */
    get upperValue(): number {
        const value = this.#number('upper-value', this.max);
        return clamp(value, this.min, this.max);
    }

    set upperValue(value: number) {
        this.setAttribute('upper-value', String(value));
    }

    /**
     * Whether the number fields are left out. Not observed: it is styled
     * entirely by a CSS attribute selector.
     */
    get hideInputs(): boolean {
        return this.hasAttribute('hide-inputs');
    }

    set hideInputs(value: boolean) {
        this.toggleAttribute('hide-inputs', value);
    }

    /** A CSS gradient for the track, or an empty string for the default one. */
    get gradient(): string {
        return this.getAttribute('gradient') ?? '';
    }

    set gradient(value: string) {
        this.setAttribute('gradient', value);
    }

    /** The name of the lower thumb and the label of its number field. */
    get lowerLabel(): string {
        return this.getAttribute('lower-label') || DEFAULTS.lowerLabel;
    }

    set lowerLabel(value: string) {
        this.setAttribute('lower-label', value);
    }

    /** The name of the upper thumb and the label of its number field. */
    get upperLabel(): string {
        return this.getAttribute('upper-label') || DEFAULTS.upperLabel;
    }

    set upperLabel(value: string) {
        this.setAttribute('upper-label', value);
    }

    /** The tooltip (`title`) of the number field of the lower thumb. */
    get lowerInputTitle(): string {
        return (
            this.getAttribute('lower-input-title') || DEFAULTS.lowerInputTitle
        );
    }

    set lowerInputTitle(value: string) {
        this.setAttribute('lower-input-title', value);
    }

    /** The tooltip (`title`) of the number field of the upper thumb. */
    get upperInputTitle(): string {
        return (
            this.getAttribute('upper-input-title') || DEFAULTS.upperInputTitle
        );
    }

    set upperInputTitle(value: string) {
        this.setAttribute('upper-input-title', value);
    }

    /** The text of the reset button. */
    get resetLabel(): string {
        return this.getAttribute('reset-label') || DEFAULTS.resetLabel;
    }

    set resetLabel(value: string) {
        this.setAttribute('reset-label', value);
    }

    /** The tooltip (`title`) of the reset button. */
    get resetTitle(): string {
        return this.getAttribute('reset-title') || DEFAULTS.resetTitle;
    }

    set resetTitle(value: string) {
        this.setAttribute('reset-title', value);
    }

    /** Puts the thumbs at the ends of the range. It dispatches nothing. */
    reset(): void {
        this.lowerValue = this.min;
        this.upperValue = this.max;
    }

    /** Puts the texts, the gradient and the values in the parts, and wires them. */
    afterRender(): void {
        const { rail, lowerRange, upperRange, lowerInput, upperInput, reset } =
            this.elems;
        for (const range of [lowerRange, upperRange]) {
            range.addEventListener('pointerdown', this.#onRangeActivate);
            range.addEventListener('focus', this.#onRangeActivate);
            range.addEventListener('input', this.#onRangeInput);
        }
        for (const input of [lowerInput, upperInput]) {
            input.addEventListener('keydown', this.#onNumberKeydown);
            input.addEventListener('blur', this.#onNumberCommit);
        }
        rail.addEventListener('click', this.#onRailClick);
        reset.addEventListener('click', this.#onResetClick);

        this.#syncTexts();
        this.#syncGradient();
        this.#syncValues();
        this.#syncActive();
    }

    /** Puts what changed in the parts: the values, the gradient or a text. */
    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;

        if (name === 'gradient') this.#syncGradient();
        else if ((VALUE_ATTRIBUTES as readonly string[]).includes(name))
            this.#syncValues();
        else this.#syncTexts();
    }

    /**
     * The track, with the two ranges over it (they do not catch the pointer
     * but with their thumbs, so a click on the track reaches the rail), the
     * number fields and the reset button.
     */
    html(): string {
        const { tagName: button } = Button;

        return `
            <div class="${css.rail}" data-elem="rail">
                <div class="${css.track}"></div>
                <div class="${css.gradient}"></div>
                <input type="range" class="${css.range} ${css.lowerRange}" data-elem="lowerRange" />
                <input type="range" class="${css.range} ${css.upperRange}" data-elem="upperRange" />
            </div>
            <div class="${css.inputs}">
                <label class="${css.inputGroup}">
                    <span class="${css.inputLabel}" data-elem="lowerLabel"></span>
                    <input type="number" class="${css.input}" data-elem="lowerInput" />
                </label>
                <label class="${css.inputGroup}">
                    <span class="${css.inputLabel}" data-elem="upperLabel"></span>
                    <input type="number" class="${css.input}" data-elem="upperInput" />
                </label>
            </div>
            <div class="${css.reset}">
                <${button} icon="${RESET_ICON}" data-elem="reset"></${button}>
            </div>
        `;
    }

    /** An attribute that is a number, or `fallback` when it is not one. */
    #number(name: string, fallback: number): number {
        const raw = this.getAttribute(name);
        const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
        return Number.isFinite(value) ? value : fallback;
    }

    /** The texts: what the parts say and what they are called. */
    #syncTexts(): void {
        const {
            lowerRange,
            upperRange,
            lowerLabel,
            upperLabel,
            lowerInput,
            upperInput,
            reset,
        } = this.elems;
        lowerLabel.textContent = this.lowerLabel;
        upperLabel.textContent = this.upperLabel;
        lowerRange.setAttribute('aria-label', this.lowerLabel);
        upperRange.setAttribute('aria-label', this.upperLabel);
        lowerInput.title = this.lowerInputTitle;
        upperInput.title = this.upperInputTitle;
        reset.text = this.resetLabel;
        reset.title = this.resetTitle;
    }

    #syncGradient(): void {
        if (this.gradient)
            this.style.setProperty('--slider-gradient', this.gradient);
        else this.style.removeProperty('--slider-gradient');
    }

    /**
     * The range and the thumbs, in the four inputs, and where the thumbs are
     * as a part of the range, for the CSS: it moves two thumbs that overlap
     * apart (`--slider-lower-ratio`, `--slider-upper-ratio`).
     */
    #syncValues(): void {
        const { lowerRange, upperRange, lowerInput, upperInput } = this.elems;
        const { min, max, step, lowerValue, upperValue } = this;

        for (const [element, value] of [
            [lowerRange, lowerValue],
            [upperRange, upperValue],
            [lowerInput, lowerValue],
            [upperInput, upperValue],
        ] as const) {
            element.min = String(min);
            element.max = String(max);
            element.step = String(step);
            element.value = String(value);
        }

        const span = max - min;
        const ratioOf = (value: number): number =>
            span > 0 ? (value - min) / span : 0;
        this.style.setProperty(
            '--slider-lower-ratio',
            String(ratioOf(lowerValue))
        );
        this.style.setProperty(
            '--slider-upper-ratio',
            String(ratioOf(upperValue))
        );
    }

    /** The thumb that was used last is the one above the other. */
    #syncActive(): void {
        const { lowerRange, upperRange } = this.elems;
        lowerRange.classList.toggle(
            css.activeRange,
            this.#activeBound === 'lower'
        );
        upperRange.classList.toggle(
            css.activeRange,
            this.#activeBound === 'upper'
        );
    }

    #activate(bound: SliderBound): void {
        this.#activeBound = bound;
        this.#syncActive();
    }

    /** The thumb that an event of one of its two controls (range or number) is about. */
    #boundOf(event: Event): SliderBound {
        const { lowerRange, lowerInput } = this.elems;
        const { currentTarget } = event;
        return currentTarget === lowerRange || currentTarget === lowerInput
            ? 'lower'
            : 'upper';
    }

    /**
     * Moves a thumb as far as the range and the other thumb let it, and tells
     * the page if it did move. When it does not move, the inputs go back to
     * where the thumb is: a number that was typed out of range, or a thumb that
     * was dragged past the other.
     */
    #move(bound: SliderBound, value: number): void {
        const lower = bound === 'lower';
        const current = lower ? this.lowerValue : this.upperValue;
        const next = lower
            ? clamp(value, this.min, this.upperValue)
            : clamp(value, this.lowerValue, this.max);

        if (next === current) {
            this.#syncValues();
            return;
        }

        if (lower) this.lowerValue = next;
        else this.upperValue = next;
        this.#dispatchValueChange();
    }

    #dispatchValueChange(): void {
        this.dispatchEvent(
            new CustomEvent<SliderValueChangeDetail>(VALUE_CHANGE_EVENT, {
                detail: { lower: this.lowerValue, upper: this.upperValue },
                bubbles: true,
            })
        );
    }

    /** The user pressed or focused a range: its thumb is the active one. */
    #onRangeActivate = (event: Event): void => {
        this.#activate(this.#boundOf(event));
    };

    /** The user moved a thumb. */
    #onRangeInput = (event: Event): void => {
        const bound = this.#boundOf(event);
        this.#activate(bound);
        this.#move(
            bound,
            (event.currentTarget as HTMLInputElement).valueAsNumber
        );
    };

    /** Enter applies the number and leaves the field. */
    #onNumberKeydown = (event: Event): void => {
        if ((event as KeyboardEvent).key !== 'Enter') return;

        event.preventDefault();
        this.#onNumberCommit(event);
        (event.currentTarget as HTMLInputElement).blur();
    };

    /** The number of a field is applied. One that is not a number goes back. */
    #onNumberCommit = (event: Event): void => {
        const { valueAsNumber } = event.currentTarget as HTMLInputElement;

        if (Number.isFinite(valueAsNumber))
            this.#move(this.#boundOf(event), valueAsNumber);
        else this.#syncValues();
    };

    /** A click on the track moves the active thumb there, to the nearest step. */
    #onRailClick = (event: MouseEvent): void => {
        if (event.target instanceof HTMLInputElement) return;

        const { left, width } = this.elems.rail.getBoundingClientRect();
        const { min, max, step } = this;
        const ratio = clamp((event.clientX - left) / width, 0, 1);
        const steps = Math.round((ratio * (max - min)) / step);
        this.#move(this.#activeBound, clamp(min + steps * step, min, max));
    };

    /** The reset button puts the thumbs at the ends, and tells the page if they moved. */
    #onResetClick = (): void => {
        const { lowerValue, upperValue } = this;

        this.reset();
        if (lowerValue !== this.lowerValue || upperValue !== this.upperValue)
            this.#dispatchValueChange();
    };
}

/** Registers the slider as a custom element. */
customElements.define(Slider.tagName, Slider);

export { Slider };
