import './loading-indicator.css';
import * as LoadingIndicatorConstants from './loading-indicator.constants';
import { LOADING_INDICATOR_ICON_POSITIONS } from './loading-indicator.types';
import type {
    LoadingIndicatorElements,
    LoadingIndicatorIconPosition,
} from './loading-indicator.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

const css = LoadingIndicatorConstants.CSS_CLASSES;

/**
 * Loading indicator component: a card with an icon and a label that appears
 * while something loads. It does not position itself: place it with CSS, in the
 * middle of the map for example, or add it to a container such as the map
 * shell. It never takes the pointer, so the map under it stays usable.
 *
 * ```html
 * <loading-indicator-component label="Loading layers" loading></loading-indicator-component>
 *
 * <loading-indicator-component
 *     label="Saving"
 *     icon="fa-solid fa-gear fa-spin"
 *     icon-position="start"
 *     loading
 * ></loading-indicator-component>
 * ```
 *
 * - `loading` attribute: the state. The card fades in while it is set and
 *   out when it is not. Whoever knows when something loads (the page, the
 *   code that listens to the map) sets it: the indicator does not listen to
 *   anything.
 * - `label` attribute: what the card says. Default: "Loading". An empty
 *   `label=""` shows no text, only the icon.
 * - `icon` attribute: the classes of the icon, as in `Button` (Font Awesome:
 *   `fa-solid fa-circle-notch fa-spin`; `fa-spin` is what makes it turn).
 *   Without it, the icon is a round spinner of its own.
 * - `icon-position` attribute: where the icon goes in relation to the label:
 *   `bottom` (default), `top`, `start` or `end`. `start` and `end` put them side
 *   by side, before or after the label in the direction of the text.
 * - Screen readers: the card is only a drawing for them. A hidden status
 *   region, which exists from the start, gets the label when `loading` is set
 *   (the default label if there is none) and is emptied when it is not, so the
 *   change is announced politely.
 * - When it is not loading the card fades out but keeps its size, so it is
 *   for placing with `position: absolute` over the map. In the normal flow,
 *   hide the whole component with `hidden`, as with any other.
 *
 * CSS variables on the host: `--loading-indicator-size` (the card is a square
 * this big; with `start` or `end` it is as big as its content),
 * `--loading-indicator-padding`, `--loading-indicator-gap`,
 * `--loading-indicator-radius`, `--loading-indicator-background`,
 * `--loading-indicator-color`, `--loading-indicator-border-color`,
 * `--loading-indicator-shadow`, `--loading-indicator-font-size` (of the
 * label), `--loading-indicator-icon-size`, `--loading-indicator-icon-color`
 * and `--loading-indicator-spinner-track-color` (of the default spinner). With
 * `prefers-reduced-motion` the card appears without moving and the default
 * spinner turns slower.
 */
class LoadingIndicator extends WebComponent<LoadingIndicatorElements> {
    static readonly tagName: string = LoadingIndicatorConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the indicator follows: `loading`, `label` and `icon`. */
    static get observedAttributes(): string[] {
        return [...LoadingIndicatorConstants.OBSERVED_ATTRIBUTES];
    }

    /** Whether something is loading: the card is shown. */
    get loading(): boolean {
        return this.hasAttribute('loading');
    }

    /** @param value - `true` while something is loading: the card is shown and the status says so. */
    set loading(value: boolean) {
        this.toggleAttribute('loading', value);
    }

    /**
     * What the card says. Without the attribute it is "Loading"; an empty one
     * shows no text.
     */
    get label(): string {
        return (
            this.getAttribute('label') ??
            LoadingIndicatorConstants.DEFAULT_LABEL
        );
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    /** Classes of the icon. Empty is the default spinner. */
    get icon(): string {
        return this.getAttribute('icon') ?? '';
    }

    set icon(value: string) {
        this.setAttribute('icon', value);
    }

    /**
     * Where the icon is in relation to the label: `bottom` (default), `top`,
     * `start` or `end`. Not observed: it is styled entirely by a CSS attribute
     * selector.
     */
    get iconPosition(): LoadingIndicatorIconPosition {
        const value = this.getAttribute('icon-position');
        return (
            LOADING_INDICATOR_ICON_POSITIONS.find(
                (position) => position === value
            ) ?? LOADING_INDICATOR_ICON_POSITIONS[0]
        );
    }

    set iconPosition(value: LoadingIndicatorIconPosition) {
        this.setAttribute('icon-position', value);
    }

    /** Fills the card and the status with the current attributes. */
    afterRender(): void {
        this.#syncLabel();
        this.#setIcon(this.icon);
        this.#syncStatus();
    }

    /**
     * Puts what changed in the card and the status. It does nothing before
     * the indicator is rendered.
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

        switch (name) {
            case 'label':
                this.#syncLabel();
                this.#syncStatus();
                break;

            case 'icon':
                this.#setIcon(newValue ?? '');
                break;

            case 'loading':
                // Changing the attribute value is not a change of state.
                if ((newValue !== null) !== (oldValue !== null)) {
                    this.#syncStatus();
                }
                break;
        }
    }

    /**
     * The card is what is seen, the status what is heard: the card is hidden
     * from assistive technology, and the status, which must be in the page
     * before its text changes to be announced, is hidden from the eyes.
     *
     * @returns The markup: the card, and the status.
     */
    html(): string {
        return `
            <div class="${css.card}" aria-hidden="true" data-elem="card">
                <span class="${css.label}" data-elem="label"></span>
                <span class="${css.icon}" data-elem="icon"></span>
            </div>
            <span class="${css.status}" role="status" data-elem="status"></span>
        `;
    }

    /** The label is set with `textContent`, never parsed as HTML. */
    #syncLabel(): void {
        this.elems.label.textContent = this.label;
    }

    /**
     * Puts in the icon: an `<i>` with the given classes, or the default
     * spinner when there are none.
     *
     * @param classNames - The classes of the icon, as in Font Awesome.
     */
    #setIcon(classNames: string): void {
        const element = document.createElement(classNames ? 'i' : 'span');
        element.className = classNames || css.spinner;
        this.elems.icon.replaceChildren(element);
    }

    /**
     * The label while loading, nothing otherwise: the change is what is
     * announced. A card with no text still announces the default one.
     */
    #syncStatus(): void {
        this.elems.status.textContent = this.loading
            ? this.label || LoadingIndicatorConstants.DEFAULT_LABEL
            : '';
    }
}

/** Registers the loading indicator as a custom element. */
customElements.define(LoadingIndicator.tagName, LoadingIndicator);

export { LoadingIndicator };
