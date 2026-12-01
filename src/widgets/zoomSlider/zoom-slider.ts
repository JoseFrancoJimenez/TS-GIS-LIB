import './zoom-slider.css';
import * as ZoomSliderConstants from './zoom-slider.constants';
import type { ZoomSliderElements } from './zoom-slider.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import type { LibMap } from '@/components/mapping/map.types';

const { DEFAULTS } = ZoomSliderConstants;
const css = ZoomSliderConstants.CSS_CLASSES;

/**
 * Zoom slider component: a vertical slider for the zoom of the map, with the
 * most zoomed out at the bottom. It is a widget, not just an element: it acts
 * on a map, so the page gives it one with `map`, and moving the slider sets
 * the zoom of the map (`setZoom()`) at once. It follows the map too: the
 * slider moves when the zoom changes by any other means (the zoom buttons, the
 * wheel, a button that goes to a place). It never looks for a map, or for the
 * element that holds it. It does not position itself: add it to a corner of the
 * map shell, or place it with CSS.
 *
 * ```typescript
 * const slider = new ZoomSlider().configure({ map, label: 'Zoom' });
 * map.shell.addContent(slider, 'topLeft');
 * ```
 *
 * - `map` property: the map it zooms (`getZoom()`, `setZoom()`, `getZoomRange()`
 *   and the map's `viewchange` event). Without one the slider is disabled. It
 *   listens while it is in the page, and stops when it leaves it.
 * - `label` attribute (or property): the name of the slider for assistive
 *   technology, which sees only a slider. "Map zoom control" unless the page
 *   sets another: set it to translate it.
 *
 * The slider is a native `<input type="range">`, so the keyboard, the focus and
 * the screen reader are the browser's.
 *
 * CSS variables on the host: `--zoom-slider-height` (default 8rem),
 * `--zoom-slider-width` (default 1.5rem), `--zoom-slider-color` and
 * `--zoom-slider-background`.
 */
class ZoomSlider extends WebComponent<ZoomSliderElements> {
    static readonly tagName: string = ZoomSliderConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...ZoomSliderConstants.OBSERVED_ATTRIBUTES];
    }

    #map: LibMap | null = null;
    #subscription: Subscription | null = null;

    /** The map it zooms. */
    set map(map: LibMap | null) {
        this.#map = map;
        this.#listen();
        this.#update();
    }

    /** The name of the slider: "Map zoom control" unless the page sets another. */
    get label(): string {
        return this.getAttribute('label') || DEFAULTS.label;
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    /** Names the slider, and puts it where the map is. */
    afterRender(): void {
        this.elems.input.addEventListener('input', this.#onInput);
        this.#syncLabel();
        this.#update();
    }

    /** The only attribute it observes is the name of the slider. */
    attributeChangedCallback(
        _name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;
        this.#syncLabel();
    }

    /** It follows the map while it is in the page. */
    override connectedCallback(): void {
        super.connectedCallback();
        this.#listen();
    }

    /** An element that left the page has no use for what the map says. */
    disconnectedCallback(): void {
        this.#subscription?.remove();
        this.#subscription = null;
    }

    /** The slider: any value between the least and the most zoom. */
    html(): string {
        return `
            <input
                type="range"
                class="${css.input}"
                step="any"
                aria-orientation="vertical"
                data-elem="input"
            />
        `;
    }

    #syncLabel(): void {
        this.elems.input.setAttribute('aria-label', this.label);
    }

    /** Follows the map when there is one and the element is in the page. */
    #listen(): void {
        this.#subscription?.remove();
        this.#subscription =
            this.isConnected && this.#map
                ? this.#map.on('viewchange', this.#onViewChange)
                : null;
    }

    /** Puts the slider where the zoom of the map is. Without a map it is off. */
    #update(): void {
        if (!this.rendered) return;

        const { input } = this.elems;
        input.disabled = !this.#map;
        if (!this.#map) return;

        const { min, max } = this.#map.getZoomRange();
        input.min = String(min);
        input.max = String(max);
        input.value = String(this.#map.getZoom());
    }

    /** The user moved the slider: that is the zoom of the map. */
    #onInput = (): void => {
        this.#map?.setZoom(Number(this.elems.input.value));
    };

    #onViewChange = (): void => {
        this.#update();
    };
}

/** Registers the zoom slider as a custom element. */
customElements.define(ZoomSlider.tagName, ZoomSlider);

export { ZoomSlider };
