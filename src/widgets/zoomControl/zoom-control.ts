import './zoom-control.css';
import * as ZoomControlConstants from './zoom-control.constants';
import type { ZoomControlElements } from './zoom-control.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import type { LibMap } from '@/components/mapping';
import { Button } from '@/ui/buttons';

const { DEFAULTS, ICONS } = ZoomControlConstants;
const css = ZoomControlConstants.CSS_CLASSES;

/**
 * A zoom in button, a zoom out button and, if asked, a vertical slider between
 * them (the most zoomed out at the bottom). It acts on a map, which the page
 * gives it with `map`: the buttons zoom by a level (`zoomBy()`) and the slider
 * sets the zoom (`setZoom()`). It follows the zoom of the map, however it
 * changes (the wheel, say). It does not position itself.
 *
 * It replaces the zoom buttons the map draws: make the map without them
 * (`zoomControl: false` in its config).
 *
 * ```typescript
 * const zoom = new ZoomControl().configure({ map, slider: true });
 * map.shell.addContent(zoom, 'topLeft');
 * ```
 *
 * - `map` property: the map it zooms, and follows while it is in the page.
 *   Without one everything is disabled.
 * - `slider` attribute (or property): whether it has the slider. Off by default.
 * - `label`, `zoom-in-label` and `zoom-out-label` attributes (or `label`,
 *   `zoomInLabel` and `zoomOutLabel`): the names of the slider and of the two
 *   icon-only buttons, for assistive technology. Defaults: "Map zoom control",
 *   "Zoom in" and "Zoom out".
 *
 * The slider is a native `<input type="range">`. The buttons need Font Awesome.
 *
 * CSS variables on the host: `--zoom-control-height`, `--zoom-control-width`,
 * `--zoom-control-color` (the filled part) and `--zoom-control-background`.
 */
class ZoomControl extends WebComponent<ZoomControlElements> {
    static readonly tagName: string = ZoomControlConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the control follows: `slider` and the names. */
    static get observedAttributes(): string[] {
        return [...ZoomControlConstants.OBSERVED_ATTRIBUTES];
    }

    /** The map it zooms. */
    #map: LibMap | null = null;

    /** What follows the view of the map, while the element is in the page. */
    #subscription: Subscription | null = null;

    /** The map it zooms. */
    /** @param map - The map to zoom, or `null` for none: then the buttons and the slider are off. */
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

    /** Wires the parts, names them and puts them where the map is. */
    afterRender(): void {
        const { zoomIn, zoomOut, slider } = this.elems;
        zoomIn.addEventListener('click', this.#onZoomInClick);
        zoomOut.addEventListener('click', this.#onZoomOutClick);
        slider.addEventListener('input', this.#onSliderInput);
        this.#syncSlider();
        this.#syncLabels();
        this.#update();
    }

    /**
     * `slider` shows or hides the slider; the other attributes are names. It
     * does nothing before the control is rendered.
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

    /** @returns The markup: zoom in, the slider, zoom out. The slider is always there, hidden unless asked for. */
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

    /** Shows the slider if the control has it, and hides it if not. */
    #syncSlider(): void {
        this.elems.slider.hidden = !this.slider;
    }

    /** Gives the two buttons and the slider their names. */
    #syncLabels(): void {
        const { zoomIn, zoomOut, slider } = this.elems;
        zoomIn.title = this.zoomInLabel;
        zoomOut.title = this.zoomOutLabel;
        slider.setAttribute('aria-label', this.label);
    }

    /** Follows the map while there is one and the element is in the page. */
    #listen(): void {
        this.#subscription?.remove();
        this.#subscription =
            this.isConnected && this.#map
                ? this.#map.on('viewChanged', this.#onViewChange)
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

    /** The user pressed the button that zooms in: one level. */
    #onZoomInClick = (): void => {
        this.#map?.zoomBy(1);
    };

    /** The user pressed the button that zooms out: one level. */
    #onZoomOutClick = (): void => {
        this.#map?.zoomBy(-1);
    };

    /** The user moved the slider: that is the zoom of the map. */
    #onSliderInput = (): void => {
        this.#map?.setZoom(Number(this.elems.slider.value));
    };

    /** The view of the map changed: the slider follows it. */
    #onViewChange = (): void => {
        this.#update();
    };
}

/** Registers the zoom control as a custom element. */
customElements.define(ZoomControl.tagName, ZoomControl);

export { ZoomControl };
