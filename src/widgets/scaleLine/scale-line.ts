import './scale-line.css';
import * as ScaleLineConstants from './scale-line.constants';
import { computeScale } from './scale-line.scale';
import type { ScaleLineElements, ScaleLineUnits } from './scale-line.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import type { LibMap } from '@/components/mapping/map.types';

const { DEFAULTS, UNIT_STEPS } = ScaleLineConstants;
const css = ScaleLineConstants.CSS_CLASSES;

/**
 * Scale line component: a bar that says how far across it is on the map, with
 * a round distance on it ("500 m"). It is a widget, not just an element: it
 * reads a map, so the page gives it one with `map`, and it follows the map as
 * it zooms and moves (the same pixels are fewer metres at a higher zoom, and
 * more of them nearer the equator). It only reads: it never acts on the map,
 * or looks for one, or for the element that holds it. It does not position
 * itself: add it to a corner of the map shell, or place it with CSS.
 *
 * ```typescript
 * const scaleLine = new ScaleLine().configure({ map, minWidth: 100 });
 * map.shell.addContent(scaleLine, 'bottomLeft');
 * ```
 *
 * - `map` property: the map it reads (`getGroundResolution()`, and the map's
 *   `viewchange` event). Without one it shows nothing. It listens while it is
 *   in the page, and stops when it leaves it.
 * - `units` attribute (or property): `metric` (the default), `imperial`, `us`
 *   or `nautical`.
 * - `min-width` and `max-width` attributes (or the `minWidth` and `maxWidth`
 *   properties), in pixels: the bar is at least `minWidth` wide (64 by
 *   default), and is not as wide as `maxWidth` if a shorter round distance
 *   fits. `maxWidth` is not set by default: there is no limit.
 *
 * CSS variables on the host: `--scale-line-color` (the text and the line) and
 * `--scale-line-background`.
 */
class ScaleLine extends WebComponent<ScaleLineElements> {
    static readonly tagName: string = ScaleLineConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...ScaleLineConstants.OBSERVED_ATTRIBUTES];
    }

    #map: LibMap | null = null;
    #subscription: Subscription | null = null;

    /** The map it reads. */
    set map(map: LibMap | null) {
        this.#map = map;
        this.#listen();
        this.#update();
    }

    /** What the scale line says distances in. */
    get units(): ScaleLineUnits {
        const units = this.getAttribute('units');
        return units !== null && Object.hasOwn(UNIT_STEPS, units)
            ? (units as ScaleLineUnits)
            : DEFAULTS.units;
    }

    set units(value: ScaleLineUnits) {
        this.setAttribute('units', value);
    }

    /** The least width of the bar, in pixels. */
    get minWidth(): number {
        return this.#pixels('min-width') ?? DEFAULTS.minWidth;
    }

    set minWidth(value: number) {
        this.setAttribute('min-width', String(value));
    }

    /** The width the bar is not as wide as, in pixels, if a shorter one fits. */
    get maxWidth(): number | undefined {
        return this.#pixels('max-width');
    }

    set maxWidth(value: number | undefined) {
        if (value === undefined) this.removeAttribute('max-width');
        else this.setAttribute('max-width', String(value));
    }

    /** Draws the scale the map has now. */
    afterRender(): void {
        this.#update();
    }

    /** Every attribute it observes changes the bar. */
    attributeChangedCallback(
        _name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue) return;
        this.#update();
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

    /** The bar, and what it stands for. It is hidden when there is no scale. */
    html(): string {
        return `
            <div class="${css.bar}" data-elem="bar" hidden>
                <span class="${css.label}" data-elem="label"></span>
            </div>
        `;
    }

    /** A positive number of pixels from an attribute, or `undefined`. */
    #pixels(name: string): number | undefined {
        const pixels = Number.parseFloat(this.getAttribute(name) ?? '');
        return pixels > 0 ? pixels : undefined;
    }

    /** Follows the map when there is one and the element is in the page. */
    #listen(): void {
        this.#subscription?.remove();
        this.#subscription =
            this.isConnected && this.#map
                ? this.#map.on('viewchange', this.#onViewChange)
                : null;
    }

    #update(): void {
        if (!this.rendered) return;

        const { bar, label } = this.elems;
        const scale = this.#map
            ? computeScale(
                  this.#map.getGroundResolution(),
                  this.units,
                  this.minWidth,
                  this.maxWidth
              )
            : null;

        bar.hidden = !scale;
        if (!scale) return;

        bar.style.width = `${scale.width}px`;
        label.textContent = scale.label;
    }

    #onViewChange = (): void => {
        this.#update();
    };
}

/** Registers the scale line as a custom element. */
customElements.define(ScaleLine.tagName, ScaleLine);

export { ScaleLine };
