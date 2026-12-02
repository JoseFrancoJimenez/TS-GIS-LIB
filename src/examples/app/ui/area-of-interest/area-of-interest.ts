import type Feature from 'ol/Feature.js';
import type Geometry from 'ol/geom/Geometry.js';
import type Projection from 'ol/proj/Projection.js';
import './area-of-interest.css';
import {
    DEFAULT_DISTANCE,
    DEFAULT_UNIT,
    figureStyle,
    SELECT_STYLE,
    TEXTS,
    UNITS,
    Z_INDEX,
} from './area-of-interest.constants';
import type {
    AreaOfInterestElements,
    BufferUnit,
} from './area-of-interest.types';
import { AppState } from '../../state';
import type { State } from '../../state';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import { OlGeometryTools, TurfGisTools } from '@/components/mapping';
import type {
    DrawTools,
    GeometryTypeName,
    GisTools,
    OlLibMap,
} from '@/components/mapping';
import { Button, ToggleButton } from '@/ui/buttons';

/** A figure that was drawn and is not applied yet. */
const isDraft = (feature: Feature): boolean => feature.get('type') === 'single';

/** A figure that is part of the applied area. */
const isApplied = (feature: Feature): boolean =>
    feature.get('type') === 'merged';

/**
 * The area of interest of the app: the user draws polygons, circles or buffers
 * on the map, and Apply joins them into the area of interest, which it tells the
 * state (`updateAOI()`). It is only for this app, so it is not in the library: it
 * is the buttons and a line of status over the `DrawTools` of the map, which draw,
 * select, delete and merge the figures on a layer of their own. What is drawn
 * and not applied is dashed blue, what is applied is yellow and what is selected
 * is red. It does not follow the state: it is the one that tells it.
 *
 * - **Draw.** The shape (a polygon, a circle or a buffer) picks what the map
 *   draws, and changing it starts drawing the other one. Undo takes the last
 *   point of the shape that is being drawn off.
 * - **Buffer.** A click on the map draws a point, and the point becomes the area
 *   around it: as far from it as the distance says, in the unit that is picked.
 *   It is a figure like the others (drawn, not applied), so it can be selected,
 *   deleted and applied. The `gisTools` make it, which can take a moment the
 *   first time, so Apply waits. If it cannot be made, the point is taken away
 *   and the line says why.
 * - **Buffer selected.** The same for the figures that are selected: each one
 *   becomes the area around it, with the same distance and unit. It stays what it
 *   was (drawn or applied, and selected); if it cannot be made, it is left as it
 *   was and the line says why. An applied figure that is buffered changes the
 *   area of interest, as one that is deleted does.
 * - **Select and Delete.** Select is a mode: clicking a figure selects it, and
 *   clicking it again unselects it. Delete removes the ones that are selected,
 *   and the area of interest is updated if one that was applied goes. Leaving the
 *   mode (or having nothing left to select) goes back to drawing.
 * - **Apply and Clear.** Apply joins everything that is drawn into the area of
 *   interest, which replaces the one that was applied before. Clear cancels the
 *   shape that is being drawn and removes every figure; if there was an area
 *   applied, the state has none any more.
 * - A line says whether an area of interest is applied.
 *
 * - `map` property: the map it draws on. Setter only, as in the other widgets
 *   that act on the map. It makes the `DrawTools` (`createDrawTools()`) and lets
 *   go of the ones it had; without a map everything is off.
 * - `start()`: starts drawing the shape that is picked: the page does it when
 *   the tool is opened. `stop()` turns drawing and selecting off: the page does
 *   it when the tool is put away. This widget does not know where it is.
 * - `active` property: whether it is drawing or selecting, which the page uses to
 *   leave the map alone (not to show where it was clicked, say).
 * - `state` property: the state it tells the area to. It is the one of the app
 *   (`AppState`) unless the page gives another, before it is used. `gisTools`:
 *   what the figures are joined and the buffers are made with, Turf by default.
 */
class AreaOfInterest extends WebComponent<AreaOfInterestElements> {
    static readonly tagName: string = 'area-of-interest';
    static readonly rootClass: RootClasses = 'area-of-interest';

    /** The state it tells the applied area to. */
    state: State = AppState;
    /** What the figures are joined with to make the area, and the buffers are made with. */
    gisTools: GisTools = new TurfGisTools();

    #map: OlLibMap | null = null;
    #tools: DrawTools | null = null;
    #subscriptions: Subscription[] = [];
    /** Whether the tool is open: only then does it draw, as when it is put away it must not. */
    #running = false;
    /** How many buffers are being made: what each one is the area around is not changed yet. */
    #pending = 0;
    /** Why the last buffer could not be drawn, until the next buffer, Apply or Clear. */
    #problem: string | null = null;

    /** The map the figures are drawn on: it has the draw tools made, and the old ones let go of. */
    set map(map: OlLibMap | null) {
        this.#release();

        if (map) {
            this.#map = map;
            this.#tools = map.createDrawTools({
                style: figureStyle,
                selectStyle: SELECT_STYLE,
                zIndex: Z_INDEX,
            });
            this.#subscriptions = [
                this.#tools.on('changed', this.#onChanged),
                this.#tools.on('drawend', this.#onDrawEnd),
                this.#tools.on('delete', this.#onFeatureDeleted),
            ];
        }
        this.whenRendered(() => this.#sync());
    }

    /** The shape the area is drawn in, as the user picked it. */
    get shape(): GeometryTypeName {
        const picked = this.rendered
            ? this.elems.shapes.querySelector<HTMLInputElement>('input:checked')
            : null;

        return (picked?.value ?? 'Polygon') as GeometryTypeName;
    }

    /** Whether it is drawing or selecting. */
    get active(): boolean {
        const tools = this.#tools;
        return Boolean(tools && (tools.isActive || tools.isSelecting));
    }

    /** Starts drawing the shape that is picked. */
    start(): void {
        if (!this.#tools) return;

        this.#running = true;
        this.#tools.start(this.shape);
        this.#sync();
    }

    /** Turns drawing and selecting off. What is drawn stays. */
    stop(): void {
        this.#running = false;
        this.#tools?.stop();
        this.#tools?.stopSelect();
        this.whenRendered(() => this.#sync());
    }

    /** Wires the buttons. */
    afterRender(): void {
        const { shapes, undo, select, remove, bufferSelected, apply, clear } =
            this.elems;

        shapes.addEventListener('change', this.#onShapeChange);
        undo.addEventListener('click', this.#onUndoClick);
        select.addEventListener('change', this.#onSelectChange);
        remove.addEventListener('click', this.#onRemoveClick);
        bufferSelected.addEventListener('click', this.#onBufferSelectedClick);
        apply.addEventListener('click', this.#onApplyClick);
        clear.addEventListener('click', this.#onClearClick);
        this.#sync();
    }

    html(): string {
        const { tagName: button } = Button;
        const { tagName: toggle } = ToggleButton;
        const units = UNITS.map(
            ({ id, label }) =>
                `<option value="${id}"${id === DEFAULT_UNIT ? ' selected' : ''}>${label}</option>`
        ).join('');

        return `
            <p class="area-of-interest__intro">${TEXTS.intro}</p>
            <details class="area-of-interest__details">
                <summary>${TEXTS.details}</summary>
                <ul>
                    ${TEXTS.help.map((line) => `<li>${line}</li>`).join('')}
                </ul>
            </details>

            <section class="area-of-interest__group">
                <h3>${TEXTS.drawCaption}</h3>
                <div class="area-of-interest__row">
                    <fieldset class="area-of-interest__shapes" data-elem="shapes">
                        <legend>${TEXTS.shapeLegend}</legend>
                        <label><input type="radio" name="area-shape" value="Polygon" checked /> ${TEXTS.polygon}</label>
                        <label><input type="radio" name="area-shape" value="Circle" /> ${TEXTS.circle}</label>
                        <label><input type="radio" name="area-shape" value="Point" /> ${TEXTS.buffer}</label>
                    </fieldset>
                    <${button} text="${TEXTS.undo}" data-elem="undo"></${button}>
                </div>
            </section>

            <section class="area-of-interest__group">
                <h3>${TEXTS.selectCaption}</h3>
                <div class="area-of-interest__row">
                    <${toggle} text="${TEXTS.select}" data-elem="select"></${toggle}>
                    <${button} text="${TEXTS.remove}" data-elem="remove"></${button}>
                </div>
            </section>

            <section class="area-of-interest__group">
                <h3>${TEXTS.bufferCaption}</h3>
                <div class="area-of-interest__row area-of-interest__buffer">
                    <label>
                        ${TEXTS.distance}
                        <input type="number" min="0" step="any" value="${DEFAULT_DISTANCE}" data-elem="distance" />
                    </label>
                    <label>
                        ${TEXTS.unit}
                        <select data-elem="unit">${units}</select>
                    </label>
                </div>
                <div class="area-of-interest__row">
                    <${button} text="${TEXTS.bufferSelected}" data-elem="bufferSelected"></${button}>
                </div>
            </section>

            <section class="area-of-interest__group">
                <h3>${TEXTS.applyCaption}</h3>
                <div class="area-of-interest__row">
                    <${button} text="${TEXTS.apply}" data-elem="apply"></${button}>
                    <${button} text="${TEXTS.clear}" data-elem="clear"></${button}>
                </div>
            </section>

            <p class="area-of-interest__message" role="status" data-elem="message"></p>
        `;
    }

    /** Lets go of the draw tools, and of what they said. */
    #release(): void {
        this.#subscriptions.forEach((subscription) => subscription.remove());
        this.#subscriptions = [];
        this.#tools?.destroy();
        this.#tools = null;
        this.#map = null;
        this.#problem = null;
    }

    /**
     * Shows what the tools are now: which buttons can be used (each one needs
     * something: a shape to undo, a figure to select, a selection to delete or to
     * buffer, a draft to apply, anything to clear), whether the distance and the
     * unit can be set (they need a map) and whether an area is applied, or what
     * went wrong with a buffer. It derives them from the tools, and does not keep
     * them.
     */
    #sync(): void {
        if (!this.rendered) return;

        const {
            distance,
            unit,
            undo,
            select,
            remove,
            bufferSelected,
            apply,
            clear,
            message,
        } = this.elems;
        const tools = this.#tools;
        const features = tools?.features ?? [];

        // Nothing left to select: leave the mode, and go on drawing.
        if (tools?.isSelecting && features.length === 0) {
            tools.stopSelect();
            if (this.#running) tools.start(this.shape);
        }
        const selecting = Boolean(tools?.isSelecting);
        const hasSelection = (tools?.selected.length ?? 0) > 0;
        const hasApplied = features.some(isApplied);

        distance.disabled = unit.disabled = !tools;
        undo.disabled = !tools?.canUndo;
        select.disabled = features.length === 0 && !selecting;
        select.pressed = selecting;
        remove.disabled = !hasSelection;
        bufferSelected.disabled = this.#pending > 0 || !hasSelection;
        apply.disabled = this.#pending > 0 || !features.some(isDraft);
        clear.disabled = features.length === 0 && !tools?.canUndo;

        message.textContent =
            this.#problem ?? (hasApplied ? TEXTS.applied : TEXTS.none);
        message.classList.toggle(
            'area-of-interest__message--applied',
            !this.#problem && hasApplied
        );
        message.classList.toggle(
            'area-of-interest__message--problem',
            Boolean(this.#problem)
        );
    }

    /**
     * The figure becomes the area around it. It stays as it was until the GIS
     * tools say what is around it (which is why Apply waits), and it stays as it
     * was if they cannot: the line says why, and the answer is whether it could
     * be done.
     */
    async #buffer(figure: Feature): Promise<boolean> {
        const geometry = figure.getGeometry();
        const projection = this.#map?.getProjection();
        if (!geometry || !projection) return false;

        this.#pending++;
        this.#sync();
        try {
            figure.setGeometry(await this.#areaAround(geometry, projection));
            return true;
        } catch (error) {
            const reason = error instanceof Error ? error.message : `${error}`;
            this.#problem = TEXTS.bufferFailed(reason);
            return false;
        } finally {
            this.#pending--;
            this.#sync();
        }
    }

    /**
     * A point was drawn: that is a buffer. A point is not an area, so the one
     * that cannot be made one is taken away, which has to wait for the point to
     * be on the layer: OpenLayers puts it there after `drawend`.
     */
    async #bufferPoint(point: Feature): Promise<void> {
        this.#problem = null;
        if (!(await this.#buffer(point))) this.#tools?.deleteFeature(point);
    }

    /** Each figure that is selected becomes the area around it. */
    async #bufferSelected(): Promise<void> {
        const tools = this.#tools;
        const figures = tools?.selected ?? [];

        this.#problem = null;
        const done = await Promise.all(
            figures.map((figure) => this.#buffer(figure))
        );

        // An applied figure that changed is a change of the area of interest, as
        // one that is deleted is (unless the map was let go of in the meantime).
        const changedArea = figures.some(
            (figure, index) => done[index] && isApplied(figure)
        );
        if (changedArea && tools === this.#tools) this.#updateArea();
    }

    /**
     * The area as far from `figure` as the distance says, in the unit that is
     * picked. It throws if that cannot be: a distance that is not more than zero,
     * or a figure that the GIS tools have no area for. It is `async` so that the
     * caller always goes on after the figure is on the layer, never before.
     */
    async #areaAround(
        figure: Geometry,
        projection: Projection
    ): Promise<Geometry> {
        const { distance, unit } = this.elems;
        if (!(Number(distance.value) > 0)) throw new Error(TEXTS.badDistance);

        const area = await this.gisTools.buffer({
            feature: {
                type: 'Feature',
                properties: {},
                geometry: OlGeometryTools.toGeoJson(figure, projection),
            },
            distance: Number(distance.value),
            unit: unit.value as BufferUnit,
        });
        if (!area) throw new Error(TEXTS.noArea);

        return OlGeometryTools.geometryFromGeoJson(area.geometry, projection);
    }

    /** Tells the state the area that is applied: the figures that were joined, joined into one. Or none, if no figure is left. */
    #updateArea(): void {
        const tools = this.#tools;
        const map = this.#map;
        if (!tools || !map) return;

        const geometries = tools.merged
            .map((feature) => feature.getGeometry())
            .filter((geometry): geometry is Geometry => Boolean(geometry));
        const area =
            geometries.length > 0
                ? OlGeometryTools.unionGeometries(
                      geometries,
                      map.getProjection(),
                      this.gisTools
                  )
                : null;

        this.state.updateAOI({ aoi: area ? area.geometry : null });
    }

    #onChanged = (): void => {
        this.#sync();
    };

    /** A point was drawn: that is a buffer, so it becomes the area around it. */
    #onDrawEnd = ({ feature }: { feature: Feature }): void => {
        if (feature.getGeometry()?.getType() === 'Point') {
            void this.#bufferPoint(feature);
        }
    };

    /** An area that was applied is gone: the area of interest is what is left of them. */
    #onFeatureDeleted = ({ feature }: { feature: Feature }): void => {
        if (isApplied(feature)) this.#updateArea();
    };

    /** The user picked another shape: the map draws that one now, and the distance matters or not. */
    #onShapeChange = (): void => {
        if (this.#running) this.start();
        else this.#sync();
    };

    #onUndoClick = (): void => {
        this.#tools?.undo();
        this.#sync();
    };

    /** Select was pressed: it enters the mode, or leaves it and goes back to drawing. */
    #onSelectChange = (): void => {
        const tools = this.#tools;
        if (!tools) return;

        if (tools.isSelecting) {
            tools.stopSelect();
            if (this.#running) tools.start(this.shape);
        } else {
            tools.startSelect();
        }
        this.#sync();
    };

    #onRemoveClick = (): void => {
        this.#tools?.deleteSelected();
        this.#sync();
    };

    #onBufferSelectedClick = (): void => {
        void this.#bufferSelected();
    };

    /** Joins the figures that are drawn into the area of interest. */
    #onApplyClick = (): void => {
        this.#problem = null;
        if (!this.#tools?.merge()) return;

        this.#updateArea();
        this.#sync();
    };

    /** Cancels the shape that is being drawn and takes every figure away, and the area. */
    #onClearClick = (): void => {
        const tools = this.#tools;
        if (!tools) return;

        const hadApplied = tools.merged.length > 0;
        this.#problem = null;
        tools.cancel();
        tools.clear();
        if (hadApplied) this.state.updateAOI({ aoi: null });
        this.#sync();
    };
}

customElements.define(AreaOfInterest.tagName, AreaOfInterest);

export { AreaOfInterest };
