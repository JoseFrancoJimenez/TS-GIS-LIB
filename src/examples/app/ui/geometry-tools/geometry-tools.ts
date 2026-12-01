import type Feature from 'ol/Feature.js';
import './geometry-tools.css';
import {
    DEFAULT_DISTANCE,
    DEFAULT_UNIT,
    figureStyle,
    ICONS,
    TEXTS,
    UNITS,
    Z_INDEX,
} from './geometry-tools.constants';
import type { GeometryToolsElements } from './geometry-tools.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import type {
    DrawTools,
    GeometryTypeName,
    OlLibMap,
} from '@/components/mapping';
import { Button, ToggleButton } from '@/ui/buttons';
import { Select } from '@/ui/select';

const typeOf = (feature: Feature): string | undefined =>
    feature.getGeometry()?.getType();

const isPoint = (feature: Feature): boolean => typeOf(feature) === 'Point';

const isPolygon = (feature: Feature): boolean =>
    typeOf(feature) === 'Polygon' || typeOf(feature) === 'MultiPolygon';

/**
 * The geometry tools of the app: the user draws points and polygons on the map,
 * selects and deletes them, draws a buffer around the points, and merges the
 * polygons that touch. It is only for this app, so it is not in the library: it
 * is the buttons, a distance and a unit over the `DrawTools` of the map, which do
 * the work (the figures are on a layer of their own, and the geometry is done by
 * the GIS tools of the map).
 *
 * - **Draw.** Point and Polygon are modes, and so is Select: one at a time, and
 *   pressing the one that is on turns it off. Undo takes the last corner of the
 *   polygon that is being drawn off, and Cancel drops that polygon. The map says
 *   what the user clicked on only when no mode is on (see `active`).
 * - **Buffer.** A polygon around each selected point, or around every point if
 *   none is selected, as far from it as the distance says, in the unit that is
 *   picked. It is off if there is no point to buffer or the distance is not more
 *   than zero.
 * - **Figures.** Merge joins the polygons that touch into one; the buffers are
 *   polygons, so they can be merged. Clear removes every figure.
 * - A line says what there is (points and polygons, and how many are selected),
 *   and another what the last thing the user asked for did.
 *
 * - `map` property: the map it draws on. Setter only, as in the other widgets
 *   that act on the map. It makes the `DrawTools` (`createDrawTools()`) and lets
 *   go of the ones it had; without a map everything is off.
 * - `active` property: whether a mode is on, which the page uses to leave the
 *   map alone (not to show where it was clicked, say).
 * - `stop()`: turns the mode that is on off. The page calls it when the tool is
 *   put away: this widget does not know where it is.
 */
class GeometryTools extends WebComponent<GeometryToolsElements> {
    static readonly tagName: string = 'geometry-tools';
    static readonly rootClass: RootClasses = 'geometry-tools';

    #tools: DrawTools | null = null;
    #subscription: Subscription | null = null;
    /** What the user is drawing, if anything: the draw tools do not say it. */
    #drawing: GeometryTypeName | null = null;
    /** True while the buffers are being drawn. */
    #busy = false;

    /** The map the figures are drawn on: it has the draw tools made, and the old ones let go of. */
    set map(map: OlLibMap | null) {
        this.#release();

        if (map) {
            this.#tools = map.createDrawTools({
                style: figureStyle,
                zIndex: Z_INDEX,
            });
            this.#subscription = this.#tools.on('changed', this.#onChanged);
        }
        this.whenRendered(() => this.#sync());
    }

    /** Whether a mode (a point, a polygon or select) is on. */
    get active(): boolean {
        const tools = this.#tools;
        return Boolean(tools && (tools.isActive || tools.isSelecting));
    }

    /** Turns the mode that is on off, if any. */
    stop(): void {
        this.#drawing = null;
        this.#tools?.stop();
        this.#tools?.stopSelect();
        this.whenRendered(() => this.#sync());
    }

    /** Names the units and wires the buttons. */
    afterRender(): void {
        const { modes, undo, cancel, remove, distance, unit } = this.elems;
        const { buffer, merge, clear } = this.elems;

        unit.itemLabel = (option) => option.label;
        unit.items = UNITS;
        unit.value = UNITS.find(({ id }) => id === DEFAULT_UNIT);

        modes.addEventListener('change', this.#onModeChange);
        undo.addEventListener('click', this.#onUndoClick);
        cancel.addEventListener('click', this.#onCancelClick);
        remove.addEventListener('click', this.#onRemoveClick);
        distance.addEventListener('input', this.#onDistanceInput);
        buffer.addEventListener('click', this.#onBufferClick);
        merge.addEventListener('click', this.#onMergeClick);
        clear.addEventListener('click', this.#onClearClick);
        this.#sync();
    }

    html(): string {
        const { tagName: button } = Button;
        const { tagName: toggle } = ToggleButton;
        const { tagName: select } = Select;

        return `
            <section class="geometry-tools__group">
                <h3>${TEXTS.drawHeading}</h3>
                <div class="geometry-tools__row" data-elem="modes">
                    <${toggle} text="${TEXTS.point}" icon="${ICONS.point}" data-elem="point"></${toggle}>
                    <${toggle} text="${TEXTS.polygon}" icon="${ICONS.polygon}" data-elem="polygon"></${toggle}>
                    <${toggle} text="${TEXTS.select}" icon="${ICONS.select}" data-elem="select"></${toggle}>
                </div>
                <div class="geometry-tools__row">
                    <${button} text="${TEXTS.undo}" icon="${ICONS.undo}" data-elem="undo"></${button}>
                    <${button} text="${TEXTS.cancel}" icon="${ICONS.cancel}" data-elem="cancel"></${button}>
                    <${button} text="${TEXTS.remove}" icon="${ICONS.remove}" data-elem="remove"></${button}>
                </div>
            </section>

            <section class="geometry-tools__group">
                <h3>${TEXTS.bufferHeading}</h3>
                <div class="geometry-tools__row">
                    <label class="geometry-tools__distance">
                        ${TEXTS.distance}
                        <input type="number" min="0" step="any" value="${DEFAULT_DISTANCE}" data-elem="distance" />
                    </label>
                    <${select} class="geometry-tools__unit" label="${TEXTS.unit}" data-elem="unit"></${select}>
                </div>
                <div class="geometry-tools__row">
                    <${button} text="${TEXTS.buffer}" icon="${ICONS.buffer}" data-elem="buffer"></${button}>
                </div>
            </section>

            <section class="geometry-tools__group">
                <h3>${TEXTS.figuresHeading}</h3>
                <div class="geometry-tools__row">
                    <${button} text="${TEXTS.merge}" icon="${ICONS.merge}" data-elem="merge"></${button}>
                    <${button} text="${TEXTS.clear}" icon="${ICONS.clear}" data-elem="clear"></${button}>
                </div>
            </section>

            <p class="geometry-tools__summary" role="status" data-elem="summary"></p>
            <p class="geometry-tools__message" role="status" data-elem="message"></p>

            <details class="geometry-tools__details">
                <summary>${TEXTS.details}</summary>
                <ul>
                    ${TEXTS.help.map((line) => `<li>${line}</li>`).join('')}
                </ul>
            </details>
        `;
    }

    /** Lets go of the draw tools, and of what they said. */
    #release(): void {
        this.#subscription?.remove();
        this.#subscription = null;
        this.#tools?.destroy();
        this.#tools = null;
        this.#drawing = null;
    }

    /**
     * Shows what the tools are now: which mode is on, which buttons can be used
     * (each one needs something: a sketch to undo, a selection to delete, a point
     * to buffer, a figure to merge) and what there is on the layer.
     */
    #sync(): void {
        if (!this.rendered) return;

        const { point, polygon, select, undo, cancel, remove } = this.elems;
        const { distance, buffer, merge, clear, summary } = this.elems;
        const tools = this.#tools;
        const features = tools?.features ?? [];
        const selected = tools?.selected ?? [];
        const targets = (selected.length > 0 ? selected : features).filter(
            isPoint
        );
        const distanceIsValid = Number(distance.value) > 0;

        point.disabled = polygon.disabled = select.disabled = !tools;
        point.pressed = Boolean(tools?.isActive) && this.#drawing === 'Point';
        polygon.pressed =
            Boolean(tools?.isActive) && this.#drawing === 'Polygon';
        select.pressed = Boolean(tools?.isSelecting);

        undo.disabled = cancel.disabled = !tools?.canUndo;
        remove.disabled = selected.length === 0;
        buffer.disabled = this.#busy || !distanceIsValid || !targets.length;
        merge.disabled = clear.disabled = features.length === 0;

        summary.textContent = TEXTS.summary(
            features.filter(isPoint).length,
            features.filter(isPolygon).length,
            selected.length
        );
    }

    /** Draws the buffers, and says what came of it. */
    async #buffer(): Promise<void> {
        const tools = this.#tools;
        const { distance, unit, message } = this.elems;
        const option = unit.value;
        if (!tools || !option) return;

        this.#busy = true;
        this.#sync();
        try {
            const buffers = await tools.buffer(
                Number(distance.value),
                option.id
            );
            message.textContent = TEXTS.buffered(buffers.length);
        } catch (error) {
            const reason = error instanceof Error ? error.message : `${error}`;
            message.textContent = TEXTS.bufferFailed(reason);
        } finally {
            this.#busy = false;
            this.#sync();
        }
    }

    #onChanged = (): void => {
        this.#sync();
    };

    /** A mode was turned on or off: the draw tools do what it says, one at a time. */
    #onModeChange = (event: Event): void => {
        const tools = this.#tools;
        if (!tools) return;

        const { point, select } = this.elems;
        const button = event.target as ToggleButton;

        if (button === select) {
            this.#drawing = null;
            if (select.pressed) tools.startSelect();
            else tools.stopSelect();
        } else if (button.pressed) {
            this.#drawing = button === point ? 'Point' : 'Polygon';
            tools.start(this.#drawing);
        } else {
            this.#drawing = null;
            tools.stop();
        }
        this.#sync();
    };

    #onUndoClick = (): void => {
        this.#tools?.undo();
        this.#sync();
    };

    #onCancelClick = (): void => {
        this.#tools?.cancel();
        this.#sync();
    };

    #onRemoveClick = (): void => {
        this.#tools?.deleteSelected();
        this.#sync();
    };

    /** The distance changed: whether it is more than zero says if there is a buffer to draw. */
    #onDistanceInput = (): void => {
        this.#sync();
    };

    #onBufferClick = (): void => {
        void this.#buffer();
    };

    #onMergeClick = (): void => {
        const merged = this.#tools?.merge();
        this.elems.message.textContent = merged
            ? TEXTS.merged(merged.length)
            : '';
        this.#sync();
    };

    #onClearClick = (): void => {
        this.#tools?.clear();
        this.elems.message.textContent = '';
        this.#sync();
    };
}

customElements.define(GeometryTools.tagName, GeometryTools);

export { GeometryTools };
