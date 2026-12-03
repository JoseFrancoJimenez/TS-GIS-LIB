import './slider.css';
import * as SliderConstants from './slider.constants';
import type {
    SliderBound,
    SliderElements,
    SliderThumbs,
    SliderValueChangeDetail,
} from './slider.types';
import { WebComponent } from '@/components';
import { Color, buildGradient } from '@/components/color';
import type { RootClasses } from '@/components';
import { clamp } from '@/utils/core';

const { DEFAULTS, VALUE_ATTRIBUTES, VALUE_CHANGE_EVENT } = SliderConstants;
const css = SliderConstants.CSS_CLASSES;

/** How many decimals a number is written with: 0.25 has 2. */
const decimalsOf = (value: number): number =>
    (String(value).split('.')[1] ?? '').length;

/**
 * Slider component (APG pattern: Slider, or Slider (Multi-Thumb) with both
 * thumbs): a thumb, or a lower and an upper one, over a track that can show
 * colours. With only the upper thumb (the default) the value is `upperValue`:
 * the slider goes from `min` to the thumb, and `lowerValue` is `min`. With only
 * the lower thumb the value is `lowerValue`: it goes from the thumb to `max`,
 * and `upperValue` is `max`.
 *
 * Both thumbs are native `<input type="range">`, so the keyboard, the focus and
 * the screen reader are the browser's. With both thumbs, a thumb never goes past
 * the other.
 *
 * The attributes are the state: `lower-value` and `upper-value` say where the
 * thumbs are, and change as the user moves them.
 *
 * - `min`, `max` and `step` attributes (or properties): the range and what a
 *   step is. 0 to 100 by 1 by default. `max` is never below `min`.
 * - `thumbs` (`thumbs`): `upper` (the default), `lower` or `both`. The thumb
 *   that is not there stays at its end of the range.
 * - `lower-value` and `upper-value` (`lowerValue` and `upperValue`): where the
 *   thumbs are. They start at the ends of the range, and are always inside it.
 * - `colors` (property only): the colours of the track, from `min` to `max`,
 *   spread evenly (the colours of a legend, say), as text: `#rgb`, `#rrggbb`,
 *   `rgb()` or `rgba()`. A colour that is none of them throws a `TypeError`, and the
 *   track stays as it was. Without colours the track has its own.
 * - `lower-label` and `upper-label` (`lowerLabel` and `upperLabel`): the names
 *   of the two thumbs for assistive technology, in English by default: set them
 *   to translate them. Each thumb has a tooltip (`title`) with its name and
 *   where it is: "Maximum value: 40".
 * - `disabled` (`disabled`): the thumbs cannot be moved, by the user or with
 *   the keys, and the slider shows it (`cursor: not-allowed`). A slider inside a
 *   disabled `<fieldset>` is off too, as any form control.
 * - `valuechange` event: the user moved a thumb (dragging it, with the keys or
 *   by clicking the track) and it really moved. `detail` is `{ lower, upper }`.
 *   Setting a value from the page dispatches nothing.
 *
 * ```typescript
 * const slider = new Slider().configure({ min: 600, max: 960, thumbs: 'both' });
 * slider.addEventListener('valuechange', (event) => {
 *     const { lower, upper } = (event as CustomEvent<SliderValueChangeDetail>).detail;
 * });
 * ```
 *
 * CSS variables on the host: `--slider-track-color`, `--slider-track-height`
 * and `--slider-thumb-size`, and `--slider-gradient` (the colours set it).
 */
class Slider extends WebComponent<SliderElements> {
    static readonly tagName: string = SliderConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the slider follows: the range, the values, the thumbs, the names and `disabled`. */
    static get observedAttributes(): string[] {
        return [...SliderConstants.OBSERVED_ATTRIBUTES];
    }

    /** The thumb the user used last, which is above the other. */
    #activeBound: SliderBound = 'lower';

    /** The colours as the page gave them, as text. */
    #colors: readonly string[] = [];

    /** The colours as `Color`s, which is what the gradient is made of. */
    #palette: readonly Color[] = [];

    /** The least value of the range (`min` attribute). 0 by default. */
    get min(): number {
        return this.#number('min', DEFAULTS.min);
    }

    set min(value: number) {
        this.setAttribute('min', String(value));
    }

    /** The greatest value of the range (`max` attribute), never below `min`. 100 by default. */
    get max(): number {
        return Math.max(this.#number('max', DEFAULTS.max), this.min);
    }

    set max(value: number) {
        this.setAttribute('max', String(value));
    }

    /** What a step of the thumbs is (`step` attribute), above zero. 1 by default. */
    get step(): number {
        const step = this.#number('step', DEFAULTS.step);
        return step > 0 ? step : DEFAULTS.step;
    }

    set step(value: number) {
        this.setAttribute('step', String(value));
    }

    /** Which thumbs it has (`thumbs` attribute): `upper` unless it says `lower` or `both`. */
    get thumbs(): SliderThumbs {
        const thumbs = this.getAttribute('thumbs');
        return thumbs === 'lower' || thumbs === 'both'
            ? thumbs
            : DEFAULTS.thumbs;
    }

    set thumbs(value: SliderThumbs) {
        this.setAttribute('thumbs', value);
    }

    /**
     * Where the lower thumb is (`lower-value` attribute): inside the range, and
     * not past the upper thumb. `min` by default, and always `min` when the slider
     * does not have this thumb.
     */
    get lowerValue(): number {
        if (this.thumbs === 'upper') return this.min;

        const value = this.#number('lower-value', this.min);
        return clamp(value, this.min, this.upperValue);
    }

    set lowerValue(value: number) {
        this.setAttribute('lower-value', String(value));
    }

    /**
     * Where the upper thumb is (`upper-value` attribute): inside the range.
     * `max` by default, and always `max` when the slider does not have this
     * thumb.
     */
    get upperValue(): number {
        if (this.thumbs === 'lower') return this.max;

        const value = this.#number('upper-value', this.max);
        return clamp(value, this.min, this.max);
    }

    set upperValue(value: number) {
        this.setAttribute('upper-value', String(value));
    }

    /** The colours of the track, as text, from `min` to `max`. None: the default track. */
    get colors(): readonly string[] {
        return this.#colors;
    }

    /**
     * @param colors - The colours of the track, spread evenly from `min` to `max`.
     * @throws {TypeError} If a colour is not `#rgb`, `#rrggbb`, `rgb()` or
     * `rgba()`: the track stays as it was.
     */
    set colors(colors: readonly string[]) {
        this.#palette = colors.map((color) => Color.parse(color));
        this.#colors = [...colors];
        if (this.rendered) this.#syncColors();
    }

    /** The name of the lower thumb, for assistive technology (`lower-label` attribute). */
    get lowerLabel(): string {
        return this.getAttribute('lower-label') || DEFAULTS.lowerLabel;
    }

    set lowerLabel(value: string) {
        this.setAttribute('lower-label', value);
    }

    /** The name of the upper thumb, for assistive technology (`upper-label` attribute). */
    get upperLabel(): string {
        return this.getAttribute('upper-label') || DEFAULTS.upperLabel;
    }

    set upperLabel(value: string) {
        this.setAttribute('upper-label', value);
    }

    /** Whether the user cannot move the thumbs (`disabled` attribute). */
    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
    }

    /**
     * Puts the names, the colours, the thumbs and the values in the parts, and
     * listens to the thumbs and to the track.
     */
    afterRender(): void {
        const { rail, lowerRange, upperRange } = this.elems;
        for (const range of [lowerRange, upperRange]) {
            range.addEventListener('pointerdown', this.#onRangeActivate);
            range.addEventListener('focus', this.#onRangeActivate);
            range.addEventListener('input', this.#onRangeInput);
        }
        rail.addEventListener('click', this.#onRailClick);

        this.#syncLabels();
        this.#syncColors();
        this.#syncThumbs();
        this.#syncValues();
        this.#syncDisabled();
        this.#syncActive();
    }

    /**
     * Puts what changed in the parts: the values, the thumbs, the disabled
     * state or a name. It does nothing before the slider is rendered.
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

        if (name === 'disabled') this.#syncDisabled();
        else if (name === 'thumbs') {
            this.#syncThumbs();
            this.#syncValues();
        } else if ((VALUE_ATTRIBUTES as readonly string[]).includes(name)) {
            this.#syncValues();
        } else this.#syncLabels();
    }

    /**
     * The track, with the two ranges over it (they do not catch the pointer
     * but with their thumbs, so a click on the track reaches the rail).
     *
     * @returns The markup of the slider.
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

    /**
     * Reads an attribute as a number.
     *
     * @param name - The attribute.
     * @param fallback - What it is when the attribute is not there, is empty or
     * is not a number.
     * @returns The number.
     */
    #number(name: string, fallback: number): number {
        const raw = this.getAttribute(name);
        const value = raw === null || raw.trim() === '' ? NaN : Number(raw);
        return Number.isFinite(value) ? value : fallback;
    }

    /** Gives each range the name of its thumb. */
    #syncLabels(): void {
        const { lowerRange, upperRange } = this.elems;
        lowerRange.setAttribute('aria-label', this.lowerLabel);
        upperRange.setAttribute('aria-label', this.upperLabel);
        this.#syncTitles();
    }

    /**
     * Gives each range a tooltip with the name of its thumb and where it is,
     * for the user of a pointer. Assistive technology has the name in
     * `aria-label` and reads the value from the range itself.
     */
    #syncTitles(): void {
        const { lowerRange, upperRange } = this.elems;
        lowerRange.title = `${this.lowerLabel}: ${this.lowerValue}`;
        upperRange.title = `${this.upperLabel}: ${this.upperValue}`;
    }

    /** A thumb that the slider does not have is not shown. */
    #syncThumbs(): void {
        const { lowerRange, upperRange } = this.elems;
        lowerRange.hidden = this.thumbs === 'upper';
        upperRange.hidden = this.thumbs === 'lower';
    }

    /** Turns the two ranges off when the slider is off, and on when it is on. */
    #syncDisabled(): void {
        const { lowerRange, upperRange } = this.elems;
        lowerRange.disabled = this.disabled;
        upperRange.disabled = this.disabled;
    }

    /** Shows the colours on the track, or the track's own when there are none. */
    #syncColors(): void {
        const gradient = buildGradient(this.#palette);

        if (gradient) this.style.setProperty('--slider-gradient', gradient);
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

        this.#syncTitles();

        // With both thumbs, each one tells assistive technology how far it can
        // go: up to the other. The inputs keep the whole range, so they are
        // drawn alike.
        if (this.thumbs === 'both') {
            lowerRange.setAttribute('aria-valuemax', String(upperValue));
            upperRange.setAttribute('aria-valuemin', String(lowerValue));
        } else {
            lowerRange.removeAttribute('aria-valuemax');
            upperRange.removeAttribute('aria-valuemin');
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

    /** Puts the thumb that was used last above the other. */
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

    /**
     * Makes a thumb the one that was used last.
     *
     * @param bound - The thumb.
     */
    #activate(bound: SliderBound): void {
        this.#activeBound = bound;
        this.#syncActive();
    }

    /**
     * The thumb that an event of its range is about.
     *
     * @param event - An event of the lower or the upper range.
     * @returns `lower` or `upper`.
     */
    #boundOf(event: Event): SliderBound {
        return event.currentTarget === this.elems.lowerRange
            ? 'lower'
            : 'upper';
    }

    /**
     * Moves a thumb as far as the range and the other thumb let it, and tells
     * the page if it did move. When it does not move, the inputs go back to
     * where the thumb is: a thumb that was dragged past the other.
     *
     * @param bound - The thumb to move.
     * @param value - Where the user took it.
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

    /** Tells the page where the thumbs are, with `valuechange`. */
    #dispatchValueChange(): void {
        this.dispatchEvent(
            new CustomEvent<SliderValueChangeDetail>(VALUE_CHANGE_EVENT, {
                detail: { lower: this.lowerValue, upper: this.upperValue },
                bubbles: true,
            })
        );
    }

    /**
     * The user pressed or focused a range: its thumb is the active one.
     *
     * @param event - The `pointerdown` or `focus` of the range.
     */
    #onRangeActivate = (event: Event): void => {
        this.#activate(this.#boundOf(event));
    };

    /**
     * The user moved a thumb: it goes where they took it, as far as it can.
     *
     * @param event - The `input` of the range.
     */
    #onRangeInput = (event: Event): void => {
        const bound = this.#boundOf(event);
        this.#activate(bound);
        this.#move(
            bound,
            (event.currentTarget as HTMLInputElement).valueAsNumber
        );
    };

    /**
     * A click on the track moves a thumb there, to the nearest step: the
     * thumb the slider has, or the one that was used last when it has both. It
     * does nothing when the click is on a thumb, or the slider is off.
     *
     * @param event - The click.
     */
    #onRailClick = (event: MouseEvent): void => {
        if (event.target instanceof HTMLInputElement) return;
        // Off, by the attribute or by a disabled fieldset around the slider.
        if (this.elems.lowerRange.matches(':disabled')) return;

        const { left, width } = this.elems.rail.getBoundingClientRect();
        const { min, max, step } = this;
        const ratio = clamp((event.clientX - left) / width, 0, 1);
        const steps = Math.round((ratio * (max - min)) / step);
        // `0 + 3 * 0.1` is 0.30000000000000004: keep the decimals of the step.
        const decimals = Math.max(decimalsOf(min), decimalsOf(step));
        const value = Number((min + steps * step).toFixed(decimals));
        const bound = this.thumbs === 'both' ? this.#activeBound : this.thumbs;
        this.#activate(bound);
        this.#move(bound, clamp(value, min, max));
    };
}

/** Registers the slider as a custom element. */
customElements.define(Slider.tagName, Slider);

export { Slider };
