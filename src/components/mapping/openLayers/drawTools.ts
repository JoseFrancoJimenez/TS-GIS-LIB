import * as OL from './olImports';
import * as gisTools from './gisTools';
import { Evented } from '@/components';

/** Geometry types accepted by DrawTools. */
type GeometryTypeName =
    | 'Point'
    | 'LineString'
    | 'Polygon'
    | 'Circle'
    | 'MultiPoint'
    | 'MultiLineString'
    | 'MultiPolygon'
    | 'GeometryCollection';

type DrawToolsOptions = {
    /** Style of this instance's layer. Can be replaced later with the `style` setter. */
    style?: OL.StyleLike;
    /** Style applied to selected features. Defaults to a transparent red with a solid border. */
    selectStyle?: OL.StyleLike;
    zIndex?: number;
};

/** Events emitted by `DrawTools`. */
type DrawToolsEvents = {
    changed: { type: string };
    drawstart: { feature: OL.Feature };
    drawabort: Record<string, never>;
    drawend: { feature: OL.Feature };
    delete: { feature: OL.Feature };
    select: { features: OL.Feature[] };
};

/** Default style applied to selected features, ready for `deleteSelected()`. */
const defaultSelectStyle = new OL.Style({
    stroke: new OL.Stroke({ color: '#dc2626', width: 2 }),
    fill: new OL.Fill({ color: 'rgba(220, 38, 38, 0.3)' }),
    image: new OL.CircleStyle({
        radius: 7,
        stroke: new OL.Stroke({ color: '#dc2626', width: 2 }),
        fill: new OL.Fill({ color: 'rgba(220, 38, 38, 0.3)' }),
    }),
});

/**
 * Draw-only tool that owns its own layer.
 *
 * Feature attributes:
 * - `type` — `'single'` for a finished figure, `'merged'` for the result of `merge()`.
 *
 * Events:
 * - `changed` — the layer's features or the sketch state changed.
 * - `drawstart` ({ feature }) — a sketch started.
 * - `drawabort` — the sketch in progress was aborted.
 * - `drawend` ({ feature }) — a figure was finished, before it's added to the layer.
 * - `delete` ({ feature }) — a feature was removed via `deleteFeature()`/`deleteSelected()`.
 * - `select` ({ features }) — the set of selected features changed (see `startSelect()`).
 */
class DrawTools extends Evented<DrawToolsEvents> {
    #map: OL.Map;
    #source = new OL.VectorSource();
    #layer: OL.VectorLayer<OL.VectorSource>;
    #draw?: OL.Draw;
    #sketch: OL.Feature | null = null;
    #selecting = false;
    #selected = new Set<OL.Feature>();
    #selectStyle: OL.StyleLike;

    constructor(map: OL.Map, options: DrawToolsOptions = {}) {
        super();

        this.#map = map;
        this.#selectStyle = options.selectStyle ?? defaultSelectStyle;
        this.#layer = new OL.VectorLayer({
            source: this.#source,
            style: options.style,
            zIndex: options.zIndex,
        });
        this.#map.addLayer(this.#layer);

        this.#source.on('addfeature', () =>
            this.emit('changed', { type: 'add' })
        );
        this.#source.on('removefeature', () =>
            this.emit('changed', { type: 'remove' })
        );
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

    get features(): OL.Feature[] {
        return this.#source.getFeatures();
    }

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

        draw.on('drawstart', (evt) => {
            this.#sketch = evt.feature;
            this.emit('changed', { type: 'drawstart' });
            this.emit('drawstart', { feature: evt.feature });
        });

        draw.on('drawabort', () => {
            this.#sketch = null;
            this.emit('changed', { type: 'drawabort' });
            this.emit('drawabort', {});
        });

        draw.on('drawend', (evt) => {
            this.#sketch = null;
            evt.feature.set('type', 'single');
            this.emit('drawend', { feature: evt.feature });
        });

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

    /** Remove a single feature from this instance's layer. */
    deleteFeature(feature: OL.Feature): void {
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

        const groups = gisTools.group(geometries, projection);
        if (!groups.length) return null;

        const merged = groups.map(
            (area) =>
                new OL.Feature({
                    geometry: gisTools.toGeometry(area, projection),
                    type: 'merged',
                })
        );
        this.#clearSelection();
        this.#source.clear();
        this.#source.addFeatures(merged);

        return merged;
    }

    clear(): void {
        this.#clearSelection();
        this.#source.clear();
    }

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
export type { GeometryTypeName, DrawToolsOptions, DrawToolsEvents };
