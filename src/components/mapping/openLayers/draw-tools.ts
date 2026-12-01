import * as OL from './ol-imports';
import { DEFAULT_SELECT_STYLE } from './draw-tools.constants';
import * as geometryTools from './ol-geometry-tools';
import type {
    DrawToolsEvents,
    DrawToolsOptions,
    GeometryTypeName,
} from './draw-tools.types';
import type {
    BufferUnit,
    GisTools,
    PointFeature,
    PolygonFeature,
} from '../gisTools/gis-tools.types';
import { Evented } from '@/components';

/**
 * Draw-only tool that owns its own layer.
 *
 * Feature attributes:
 * - `type` — `'single'` for a finished figure, `'merged'` for the result of
 *   `merge()`, `'buffer'` for the polygon that `buffer()` draws around a point.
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
    #map: OL.Map;
    #gisTools: GisTools;
    #source = new OL.VectorSource();
    #layer: OL.VectorLayer<OL.VectorSource>;
    #draw?: OL.Draw;
    #sketch: OL.Feature | null = null;
    #selecting = false;
    #selected = new Set<OL.Feature>();
    #selectStyle: OL.StyleLike;

    /**
     * @param map The map of OpenLayers the tools draw on.
     * @param gisTools What `merge()` and `buffer()` do the geometry with.
     * @param options The style and the `zIndex` of the layer, and the select style.
     */
    constructor(
        map: OL.Map,
        gisTools: GisTools,
        options: DrawToolsOptions = {}
    ) {
        super();

        this.#map = map;
        this.#gisTools = gisTools;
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

    /** Replace the style of this instance's layer. */
    set style(style: OL.StyleLike) {
        this.#layer.setStyle(style);
    }

    /** Replace the style applied to selected features. */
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

    /** Start drawing `type` on this instance's layer, replacing any previous draw interaction. */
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

    /** Remove a single feature from this instance's layer. Does nothing for a feature that is not on it. */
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

    /** Group intersecting/overlapping features and union each group into a `'merged'` feature, replacing the layer's contents. Returns null if there was nothing to merge. */
    merge(): OL.Feature[] | null {
        const features = this.features;
        if (!features.length) return null;

        const projection = this.#map.getView().getProjection();
        const geometries = features
            .map((f) => f.getGeometry())
            .filter((g): g is OL.Geometry => !!g);

        const groups = geometryTools.group(
            geometries,
            projection,
            this.#gisTools
        );
        if (!groups.length) return null;

        const merged = groups.map(
            (area) =>
                new OL.Feature({
                    geometry: geometryTools.toGeometry(area, projection),
                    type: 'merged',
                })
        );
        this.#clearSelection();
        this.#source.clear();
        this.#source.addFeatures(merged);

        return merged;
    }

    /**
     * Draw a polygon around each point, `distance` away from it, on this
     * instance's layer (`type` is `'buffer'`), and return the polygons. The points
     * that are selected are the ones that get one; if nothing is selected, every
     * point on the layer does. What is not a point never does.
     *
     * It is asynchronous because the buffer of the GIS tools is: it loads its
     * library the first time (see `GisTools.bufferPoint()`). `distance` is more
     * than zero.
     */
    async buffer(distance: number, unit: BufferUnit): Promise<OL.Feature[]> {
        const projection = this.#map.getView().getProjection();

        const circles = await Promise.all(
            this.#pointsToBuffer().map((point) =>
                this.#gisTools.bufferPoint({
                    feature: {
                        type: 'Feature',
                        properties: {},
                        geometry: geometryTools.toGeoJson(
                            point.getGeometry()!,
                            projection
                        ) as PointFeature['geometry'],
                    },
                    distance,
                    unit,
                })
            )
        );

        const buffers = circles
            .filter((circle): circle is PolygonFeature => circle !== null)
            .map(
                (circle) =>
                    new OL.Feature({
                        geometry: geometryTools.geometryFromGeoJson(
                            circle.geometry,
                            projection
                        ),
                        type: 'buffer',
                    })
            );
        this.#source.addFeatures(buffers);

        return buffers;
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

    #onFeatureAdded = (): void => {
        this.emit('changed', { type: 'add' });
    };

    #onFeatureRemoved = (): void => {
        this.emit('changed', { type: 'remove' });
    };

    #onDrawStart = (event: OL.DrawEvent): void => {
        this.#sketch = event.feature;
        this.emit('changed', { type: 'drawstart' });
        this.emit('drawstart', { feature: event.feature });
    };

    #onDrawAbort = (): void => {
        this.#sketch = null;
        this.emit('changed', { type: 'drawabort' });
        this.emit('drawabort', {});
    };

    #onDrawEnd = (event: OL.DrawEvent): void => {
        this.#sketch = null;
        event.feature.set('type', 'single');
        this.emit('drawend', { feature: event.feature });
    };

    #onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') this.cancel();
        if (event.key === 'z' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            this.undo();
        }
    };

    #onSelectClick = (evt: OL.MapBrowserEvent): void => {
        const feature = this.#featureAtPixel(evt.pixel);
        if (feature) this.#toggleSelected(feature);
    };

    /** The points that `buffer()` is for: the selected ones, or all of them if nothing is selected. */
    #pointsToBuffer(): OL.Feature[] {
        const candidates =
            this.#selected.size > 0 ? this.selected : this.features;

        return candidates.filter(
            (feature) => feature.getGeometry() instanceof OL.Point
        );
    }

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

    #clearSelection(): void {
        if (this.#selected.size === 0) return;

        for (const feature of this.#selected) feature.setStyle(undefined);
        this.#selected.clear();
        this.emit('changed', { type: 'select' });
        this.emit('select', { features: [] });
    }
}

export { DrawTools };
