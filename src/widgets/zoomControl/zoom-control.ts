import './zoom-control.css';
import * as ZoomControlConstants from './zoom-control.constants';
import type { ZoomControlElements } from './zoom-control.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import type { LibMap } from '@/components/mapping/map.types';
import { Button } from '@/ui/buttons';

const { DEFAULTS, ICONS } = ZoomControlConstants;
const css = ZoomControlConstants.CSS_CLASSES;

/**
 * Zoom control component: a button to zoom in and a button to zoom out, one over
 * the other, and between them, if the page asks for it, a vertical slider for the
 * zoom, with the most zoomed out at the bottom. It is a widget, not just an
 * element: it acts on a map, so the page gives it one with `map`. The buttons
 * zoom the map by a level (`zoomBy()`, with an animation) and the slider sets
 * its zoom (`setZoom()`) as it moves. It follows the map too: the slider moves
 * when the zoom changes by any other means (the wheel, a button that goes to a
 * place). It never looks for a map, or for the element that holds it. It does
 * not position itself: add it to a corner of the map shell, or place it with
 * CSS.
 *
 * It replaces the zoom buttons that the map draws itself: make the map without
 * them (`zoomControl: false` in its config).
 *
 * ```typescript
 * const zoom = new ZoomControl().configure({ map, slider: true });
 * map.shell.addContent(zoom, 'topLeft');
 * ```
 *
 * - `map` property: the map it zooms (`getZoom()`, `setZoom()`, `zoomBy()`,
 *   `getZoomRange()` and the map's `viewchange` event). Without one everything
 *   is disabled. It listens while it is in the page, and stops when it leaves it.
 * - `slider` attribute (or property): whether it has the slider. It does not by
 *   default, as the zoom buttons it replaces.
 * - `label`, `zoom-in-label` and `zoom-out-label` attributes (or the `label`,
 *   `zoomInLabel` and `zoomOutLabel` properties): the names of the slider and of
 *   the two buttons, which show only an icon, for assistive technology. Defaults:
 *   "Map zoom control", "Zoom in" and "Zoom out": set them to translate them.
 *
 * The slider is a native `<input type="range">`, so the keyboard, the focus and
 * the screen reader are the browser's. The buttons need Font Awesome, as the
 * panel's close button does.
 *
 * CSS variables on the host: `--zoom-control-height` (of the slider, default
 * 8rem), `--zoom-control-width` (of the slider, default 1.5rem),
 * `--zoom-control-color` (of the part of the slider that is filled) and
 * `--zoom-control-background`.
 */
class ZoomControl extends WebComponent<ZoomControlElements> {
    static readonly tagName: string = ZoomControlConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...ZoomControlConstants.OBSERVED_ATTRIBUTES];
    }

    #map: LibMap | null = null;
    #subscription: Subscription | null = null;

    /** The map it zooms. */
    set map(map: LibMap | null) {
        this.#map = map;
        this.#listen();
        this.#update();
    }

    /** Whether the control has the slider between the buttons. */
    get slider(): boolean {
        return this.hasAttribute('slider');
    }

    set slider(value: boolean) {
        this.toggleAttribute('slider', value);
    }

    /** The name of the slider: "Map zoom control" unless the page sets another. */
    get label(): string {
        return this.getAttribute('label') || DEFAULTS.label;
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    /** The name of the button that zooms in. */
    get zoomInLabel(): string {
        return this.getAttribute('zoom-in-label') || DEFAULTS.zoomInLabel;
    }

    set zoomInLabel(value: string) {
        this.setAttribute('zoom-in-label', value);
    }

    /** The name of the button that zooms out. */
    get zoomOutLabel(): string {
        return this.getAttribute('zoom-out-label') || DEFAULTS.zoomOutLabel;
    }

    set zoomOutLabel(value: string) {
        this.setAttribute('zoom-out-label', value);
    }

    /** Shows the slider if asked, names the parts, puts them where the map is and wires them. */
    afterRender(): void {
        const { zoomIn, zoomOut, slider } = this.elems;
        zoomIn.addEventListener('click', this.#onZoomInClick);
        zoomOut.addEventListener('click', this.#onZoomOutClick);
        slider.addEventListener('input', this.#onSliderInput);
        this.#syncSlider();
        this.#syncLabels();
        this.#update();
    }

    /** `slider` shows or hides the slider; every other attribute it observes is a name. */
    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;

        if (name === 'slider') this.#syncSlider();
        else this.#syncLabels();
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

    /**
     * Zoom in, the slider (any value between the least and the most), zoom out.
     * The slider is always there and hidden unless the page asks for it, so that
     * asking for it later needs no new markup.
     */
    html(): string {
        const { tagName: button } = Button;

        return `
            <${button} class="${css.button}" icon="${ICONS.zoomIn}" data-elem="zoomIn"></${button}>
            <input
                type="range"
                class="${css.slider}"
                step="any"
                aria-orientation="vertical"
                data-elem="slider"
            />
            <${button} class="${css.button}" icon="${ICONS.zoomOut}" data-elem="zoomOut"></${button}>
        `;
    }

    #syncSlider(): void {
        this.elems.slider.hidden = !this.slider;
    }

    #syncLabels(): void {
        const { zoomIn, zoomOut, slider } = this.elems;
        zoomIn.title = this.zoomInLabel;
        zoomOut.title = this.zoomOutLabel;
        slider.setAttribute('aria-label', this.label);
    }

    /** Follows the map when there is one and the element is in the page. */
    #listen(): void {
        this.#subscription?.remove();
        this.#subscription =
            this.isConnected && this.#map
                ? this.#map.on('viewchange', this.#onViewChange)
                : null;
    }

    /** Puts the slider where the zoom of the map is. Without a map all is off. */
    #update(): void {
        if (!this.rendered) return;

        const { zoomIn, zoomOut, slider } = this.elems;
        const map = this.#map;
        zoomIn.disabled = !map;
        zoomOut.disabled = !map;
        slider.disabled = !map;
        if (!map) return;

        const { min, max } = map.getZoomRange();
        slider.min = String(min);
        slider.max = String(max);
        slider.value = String(map.getZoom());
    }

    #onZoomInClick = (): void => {
        this.#map?.zoomBy(1);
    };

    #onZoomOutClick = (): void => {
        this.#map?.zoomBy(-1);
    };

    /** The user moved the slider: that is the zoom of the map. */
    #onSliderInput = (): void => {
        this.#map?.setZoom(Number(this.elems.slider.value));
    };

    #onViewChange = (): void => {
        this.#update();
    };
}

/** Registers the zoom control as a custom element. */
customElements.define(ZoomControl.tagName, ZoomControl);

export { ZoomControl };
