import * as OL from '../ol-imports';
import { DEFAULT_SELECT_STYLE } from './draw-tools.constants';
import * as geometryTools from '../geometryTools/ol-geometry-tools';
import type {
    DrawToolsEvents,
    DrawToolsOptions,
    FigureType,
    GeometryTypeName,
} from './draw-tools.types';
import { Evented } from '@/components';

/**
 * Draw-only tool that owns its own layer.
 *
 * Feature attributes:
 * - `type` — `'single'` for a finished figure (drawn, or put there with
 *   `addFeature()`), `'merged'` for the result of `merge()` (or put there as such).
 *
 * Events:
 * - `changed` — the layer's features or the sketch state changed.
 * - `drawstart` ({ feature }) — a sketch started.
 * - `drawabort` — the sketch in progress was aborted.
 * - `drawend` ({ feature }) — a figure was finished, before it's added to the layer.
 * - `delete` ({ feature }) — a feature was removed via `deleteFeature()`/`deleteSelected()`.
 * - `select` ({ features }) — the set of selected features changed (see `startSelect()`).
 *
 * `destroy()` takes the tools off the map when they are no longer needed.
 */
class DrawTools extends Evented<DrawToolsEvents> {
    /** The map of OpenLayers the tools draw on. */
    #map: OL.Map;

    /** The features of the tools. */
    #source = new OL.VectorSource();

    /** The layer of the tools, over the map. */
    #layer: OL.VectorLayer<OL.VectorSource>;

    /** The draw interaction while the tools are drawing. */
    #draw?: OL.Draw;

    /** The figure being drawn, if there is one. */
    #sketch: OL.Feature | null = null;

    /** Whether a click on a feature selects it. */
    #selecting = false;

    /** The features that are selected. */
    #selected = new Set<OL.Feature>();

    /** How a selected feature is drawn. */
    #selectStyle: OL.StyleLike;

    /**
     * @param map - The map of OpenLayers the tools draw on.
     * @param options - The style and the `zIndex` of the layer, and the select style.
     */
    constructor(map: OL.Map, options: DrawToolsOptions = {}) {
        super();

        this.#map = map;
        this.#selectStyle = options.selectStyle ?? DEFAULT_SELECT_STYLE;
        this.#layer = new OL.VectorLayer({
            source: this.#source,
            style: options.style,
            zIndex: options.zIndex,
        });
        this.#map.addLayer(this.#layer);

        this.#source.on('addfeature', this.#onFeatureAdded);
        this.#source.on('removefeature', this.#onFeatureRemoved);
    }

    /** @param style - The style that replaces the one of this instance's layer. */
    set style(style: OL.StyleLike) {
        this.#layer.setStyle(style);
    }

    /** @param style - The style that replaces the one applied to selected features. */
    set selectStyle(style: OL.StyleLike) {
        this.#selectStyle = style;
        for (const feature of this.#selected) feature.setStyle(style);
    }

    /** The features on this instance's layer. */
    get features(): OL.Feature[] {
        return this.#source.getFeatures();
    }

    /** True while a draw interaction is on the map: `start()` was called and `stop()` was not. */
    get isActive(): boolean {
        return !!this.#draw;
    }

    /** True while select mode is active (clicking features adds/removes them from `selected`). */
    get isSelecting(): boolean {
        return this.#selecting;
    }

    /** The features on this instance's layer currently selected via `startSelect()`. */
    get selected(): OL.Feature[] {
        return [...this.#selected];
    }

    /** True while a sketch is in progress (at least one vertex placed, not finished). */
    get canUndo(): boolean {
        return !!this.#sketch;
    }

    /** The current features with `type === 'merged'`. */
    get merged(): OL.Feature[] {
        return this.features.filter((f) => f.get('type') === 'merged');
    }

    /**
     * Start drawing on this instance's layer, replacing any previous draw interaction.
     *
     * @param type - What to draw: a point, a line, a polygon...
     */
    start(type: GeometryTypeName): void {
        this.stop();
        this.stopSelect();

        const draw = new OL.Draw({ source: this.#source, type });
        draw.on('drawstart', this.#onDrawStart);
        draw.on('drawabort', this.#onDrawAbort);
        draw.on('drawend', this.#onDrawEnd);

        this.#draw = draw;
        this.#map.addInteraction(draw);
        document.addEventListener('keydown', this.#onKeyDown);
    }

    /** Stop drawing: aborts any sketch in progress and removes the draw interaction. */
    stop(): void {
        if (!this.#draw) return;

        this.#draw.abortDrawing();
        this.#map.removeInteraction(this.#draw);
        this.#draw = undefined;
        document.removeEventListener('keydown', this.#onKeyDown);
    }

    /** Undo while drawing: remove the last vertex of the sketch in progress. */
    undo(): void {
        if (!this.#draw || !this.#sketch) return;

        this.#draw.removeLastPoint();
    }

    /** Cancel the sketch in progress, if any. The draw interaction stays active for the next figure. */
    cancel(): void {
        this.#draw?.abortDrawing();
    }

    /**
     * Put a figure that was not drawn here (a saved area, say) on this instance's
     * layer, with `type` as its `type` attribute. Does nothing if it is on it already.
     *
     * @param feature - The figure.
     * @param type - Its `type` attribute: `single` or `merged`.
     */
    addFeature(feature: OL.Feature, type: FigureType = 'single'): void {
        if (this.#source.hasFeature(feature)) return;

        feature.set('type', type);
        this.#source.addFeature(feature);
    }

    /**
     * Remove a single feature from this instance's layer. Does nothing for a feature that is not on it.
     *
     * @param feature - The feature.
     */
    deleteFeature(feature: OL.Feature): void {
        if (!this.#source.hasFeature(feature)) return;

        if (this.#selected.delete(feature)) {
            this.emit('changed', { type: 'select' });
            this.emit('select', { features: this.selected });
        }

        feature.setStyle(undefined);
        this.#source.removeFeature(feature);
        this.emit('delete', { feature });
    }

    /** Delete all currently selected features. */
    deleteSelected(): void {
        for (const feature of this.selected) this.deleteFeature(feature);
    }

    /** Enter select mode: clicking a feature on this instance's layer toggles it in/out of `selected`. */
    startSelect(): void {
        if (this.#selecting) return;

        this.stop();
        this.#selecting = true;
        this.#map.on('singleclick', this.#onSelectClick);
    }

    /** Exit select mode and clear the current selection. */
    stopSelect(): void {
        if (!this.#selecting) return;

        this.#selecting = false;
        this.#map.un('singleclick', this.#onSelectClick);
        this.#clearSelection();
    }

    /**
     * Group intersecting/overlapping features and union each group into a
     * `'merged'` feature, replacing the layer's contents. Returns null if there
     * was nothing to merge. The layer is swapped, never seen empty by `changed`.
     *
     * @returns The merged features, or `null` if there was nothing to merge.
     */
    merge(): OL.Feature[] | null {
        const features = this.features;
        if (!features.length) return null;

        const projection = this.#map.getView().getProjection();
        const geometries = features
            .map((f) => f.getGeometry())
            .filter((g): g is OL.Geometry => !!g);

        const groups = geometryTools.group(geometries, projection);
        if (!groups.length) return null;

        const merged = groups.map(
            (area) =>
                new OL.Feature({
                    geometry: geometryTools.toGeometry(area, projection),
                    type: 'merged',
                })
        );
        this.#clearSelection();
        // Fast clear: no event per feature, so no `changed` finds the layer empty.
        this.#source.clear(true);
        this.#source.addFeatures(merged);

        return merged;
    }

    /** Remove every feature from this instance's layer, and clear the selection. */
    clear(): void {
        this.#clearSelection();
        this.#source.clear();
    }

    /**
     * Take the tools off the map: stop drawing and selecting, remove the layer
     * and stop listening to its source. The tools are not to be used afterwards.
     */
    destroy(): void {
        this.stop();
        this.stopSelect();
        this.#source.un('addfeature', this.#onFeatureAdded);
        this.#source.un('removefeature', this.#onFeatureRemoved);
        this.#map.removeLayer(this.#layer);
    }

    /** A feature was added to the layer: `changed` says so. */
    #onFeatureAdded = (): void => {
        this.emit('changed', { type: 'add' });
    };

    /** A feature was removed from the layer: `changed` says so. */
    #onFeatureRemoved = (): void => {
        this.emit('changed', { type: 'remove' });
    };

    /**
     * A sketch started: `changed` and `drawstart` say so.
     *
     * @param event - The event of the draw interaction.
     */
    #onDrawStart = (event: OL.DrawEvent): void => {
        this.#sketch = event.feature;
        this.emit('changed', { type: 'drawstart' });
        this.emit('drawstart', { feature: event.feature });
    };

    /** The sketch in progress was aborted: `changed` and `drawabort` say so. */
    #onDrawAbort = (): void => {
        this.#sketch = null;
        this.emit('changed', { type: 'drawabort' });
        this.emit('drawabort', {});
    };

    /**
     * A figure was finished: it is a `single` one, and `drawend` says so.
     *
     * @param event - The event of the draw interaction.
     */
    #onDrawEnd = (event: OL.DrawEvent): void => {
        this.#sketch = null;
        event.feature.set('type', 'single');
        this.emit('drawend', { feature: event.feature });
    };

    /**
     * Escape cancels the sketch; Ctrl or Cmd with Z undoes the last vertex.
     *
     * @param event - The key.
     */
    #onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') this.cancel();
        if (event.key === 'z' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            this.undo();
        }
    };

    /**
     * A click while selecting: the feature under it is selected, or not any more.
     *
     * @param evt - The click on the map.
     */
    #onSelectClick = (evt: OL.MapBrowserEvent): void => {
        const feature = this.#featureAtPixel(evt.pixel);
        if (feature) this.#toggleSelected(feature);
    };

    /**
     * The feature of this instance's layer at a pixel.
     *
     * @param pixel - The pixel of the map.
     * @returns The feature, or `null` if there is none.
     */
    #featureAtPixel(pixel: OL.Pixel): OL.Feature | null {
        let found: OL.Feature | null = null;

        this.#map.forEachFeatureAtPixel(
            pixel,
            (feature) => {
                found = feature as OL.Feature;
                return true;
            },
            { layerFilter: (layer) => layer === this.#layer }
        );

        return found;
    }

    /**
     * Selects a feature, or takes it off the selection, and says so.
     *
     * @param feature - The feature.
     */
    #toggleSelected(feature: OL.Feature): void {
        if (this.#selected.has(feature)) {
            this.#selected.delete(feature);
            feature.setStyle(undefined);
        } else {
            this.#selected.add(feature);
            feature.setStyle(this.#selectStyle);
        }

        this.emit('changed', { type: 'select' });
        this.emit('select', { features: this.selected });
    }

    /** Takes every feature off the selection, and says so if there were any. */
    #clearSelection(): void {
        if (this.#selected.size === 0) return;

        for (const feature of this.#selected) feature.setStyle(undefined);
        this.#selected.clear();
        this.emit('changed', { type: 'select' });
        this.emit('select', { features: [] });
    }
}

export { DrawTools };
