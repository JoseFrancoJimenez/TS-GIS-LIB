import './slider.css';
import * as SliderConstants from './slider.constants';
import type {
    SliderBound,
    SliderElements,
    SliderValueChangeDetail,
} from './slider.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { clamp } from '@/utils/core';

const { DEFAULTS, VALUE_ATTRIBUTES, VALUE_CHANGE_EVENT } = SliderConstants;
const css = SliderConstants.CSS_CLASSES;

/**
 * Slider component (APG pattern: Slider (Multi-Thumb)): a range with two
 * thumbs, a lower and an upper one, over a track that can show colours.
 *
 * Both thumbs are native `<input type="range">`, so the keyboard, the focus and
 * the screen reader are the browser's. The thumb the user used last is above the
 * other, so that two thumbs at the same place can be told apart. A click on the
 * track moves that thumb there. A thumb never goes past the other, and each one
 * says so to assistive technology: the lower thumb's `aria-valuemax` is the
 * upper value, and the upper thumb's `aria-valuemin` is the lower value.
 *
 * The attributes are the state: `lower-value` and `upper-value` say where the
 * thumbs are, and change as the user moves them.
 *
 * - `min`, `max` and `step` attributes (or properties): the range and what a
 *   step is. 0 to 100 by 1 by default. `max` is never below `min`.
 * - `lower-value` and `upper-value` (`lowerValue` and `upperValue`): where the
 *   thumbs are. They start at the ends of the range, and are always inside it.
 * - `gradient`: a CSS gradient for the track, such as one made with
 *   `buildGradient()` from the colours of a legend.
 * - `lower-label` and `upper-label` (`lowerLabel` and `upperLabel`): the names
 *   of the two thumbs for assistive technology, in English by default: set them
 *   to translate them.
 * - `disabled` (`disabled`): the thumbs cannot be moved, by the user or with
 *   the keys, and the slider shows it (`cursor: not-allowed`). A slider inside a
 *   disabled `<fieldset>` is off too, as any form control.
 * - `valuechange` event: the user moved a thumb (dragging it, with the keys or
 *   by clicking the track) and it really moved. `detail` is `{ lower, upper }`.
 *   Setting a value from the page dispatches nothing.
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
 * sets it).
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

    /** A CSS gradient for the track, or an empty string for the default one. */
    get gradient(): string {
        return this.getAttribute('gradient') ?? '';
    }

    set gradient(value: string) {
        this.setAttribute('gradient', value);
    }

    /** The name of the lower thumb, for assistive technology. */
    get lowerLabel(): string {
        return this.getAttribute('lower-label') || DEFAULTS.lowerLabel;
    }

    set lowerLabel(value: string) {
        this.setAttribute('lower-label', value);
    }

    /** The name of the upper thumb, for assistive technology. */
    get upperLabel(): string {
        return this.getAttribute('upper-label') || DEFAULTS.upperLabel;
    }

    set upperLabel(value: string) {
        this.setAttribute('upper-label', value);
    }

    /** Whether the user cannot move the thumbs. */
    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
    }

    /** Puts the names, the gradient and the values in the parts, and wires them. */
    afterRender(): void {
        const { rail, lowerRange, upperRange } = this.elems;
        for (const range of [lowerRange, upperRange]) {
            range.addEventListener('pointerdown', this.#onRangeActivate);
            range.addEventListener('focus', this.#onRangeActivate);
            range.addEventListener('input', this.#onRangeInput);
        }
        rail.addEventListener('click', this.#onRailClick);

        this.#syncLabels();
        this.#syncGradient();
        this.#syncValues();
        this.#syncDisabled();
        this.#syncActive();
    }

    /** Puts what changed in the parts: the values, the gradient or a name. */
    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;

        if (name === 'gradient') this.#syncGradient();
        else if (name === 'disabled') this.#syncDisabled();
        else if ((VALUE_ATTRIBUTES as readonly string[]).includes(name))
            this.#syncValues();
        else this.#syncLabels();
    }

    /**
     * The track, with the two ranges over it (they do not catch the pointer
     * but with their thumbs, so a click on the track reaches the rail).
     */
    html(): string {
        return `
            <div class="${css.rail}" data-elem="rail">
                <div class="${css.track}"></div>
                <div class="${css.gradient}"></div>
                <input type="range" class="${css.range} ${css.lowerRange}" data-elem="lowerRange" />
                <input type="range" class="${css.range} ${css.upperRange}" data-elem="upperRange" />
            </div>
        `;
    }

    /** An attribute that is a number, or `fallback` when it is not one. */
    #number(name: string, fallback: number): number {
        const raw = this.getAttribute(name);
        const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
        return Number.isFinite(value) ? value : fallback;
    }

    /** The names of the two thumbs. */
    #syncLabels(): void {
        const { lowerRange, upperRange } = this.elems;
        lowerRange.setAttribute('aria-label', this.lowerLabel);
        upperRange.setAttribute('aria-label', this.upperLabel);
    }

    /** The thumbs are off when the slider is. */
    #syncDisabled(): void {
        const { lowerRange, upperRange } = this.elems;
        lowerRange.disabled = this.disabled;
        upperRange.disabled = this.disabled;
    }

    #syncGradient(): void {
        if (this.gradient)
            this.style.setProperty('--slider-gradient', this.gradient);
        else this.style.removeProperty('--slider-gradient');
    }

    /**
     * The range and the thumbs, in the two inputs, and where the thumbs are as
     * a part of the range, for the CSS: it moves two thumbs that overlap apart
     * (`--slider-lower-ratio`, `--slider-upper-ratio`).
     */
    #syncValues(): void {
        const { lowerRange, upperRange } = this.elems;
        const { min, max, step, lowerValue, upperValue } = this;

        for (const [element, value] of [
            [lowerRange, lowerValue],
            [upperRange, upperValue],
        ] as const) {
            element.min = String(min);
            element.max = String(max);
            element.step = String(step);
            element.value = String(value);
        }

        // Each thumb tells assistive technology how far it can go: up to the
        // other thumb. The inputs keep the whole range, so they are drawn alike.
        lowerRange.setAttribute('aria-valuemax', String(upperValue));
        upperRange.setAttribute('aria-valuemin', String(lowerValue));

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

    /** The thumb that an event of its range is about. */
    #boundOf(event: Event): SliderBound {
        return event.currentTarget === this.elems.lowerRange
            ? 'lower'
            : 'upper';
    }

    /**
     * Moves a thumb as far as the range and the other thumb let it, and tells
     * the page if it did move. When it does not move, the inputs go back to
     * where the thumb is: a thumb that was dragged past the other.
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

    /** A click on the track moves the active thumb there, to the nearest step. */
    #onRailClick = (event: MouseEvent): void => {
        if (event.target instanceof HTMLInputElement) return;
        // Off, by the attribute or by a disabled fieldset around the slider.
        if (this.elems.lowerRange.matches(':disabled')) return;

        const { left, width } = this.elems.rail.getBoundingClientRect();
        const { min, max, step } = this;
        const ratio = clamp((event.clientX - left) / width, 0, 1);
        const steps = Math.round((ratio * (max - min)) / step);
        this.#move(this.#activeBound, clamp(min + steps * step, min, max));
    };
}

/** Registers the slider as a custom element. */
customElements.define(Slider.tagName, Slider);

export { Slider };
