import 'ol/ol.css';
import * as OL from './olImports';
import { LayerStateTracker } from './olLayerStateTracker';
import { DrawTools } from './drawTools';
import type { DrawToolsOptions } from './drawTools.types';
import { BaseLibMap } from '../baseLibMap';
import * as MapDefaults from '../map-defaults';
import type * as MapTypes from '../map.types';
import type { Subscription } from '@/components';

/** Manages the OpenLayers map instance */
class OlLibMap extends BaseLibMap implements MapTypes.LibMap {
    /** Event names handled by LibMap itself instead of being proxied to OL. */
    static #EVENTS = new Set<string>([
        'layer:added',
        'layer:removed',
        'layer:loaderror',
        'layer:loadsuccess',
        'layerLoadErrorsChanged',
        'busy',
        'idle',
        'viewchange',
    ]);

    protected olMap: OL.Map;
    protected layerStateTracker: LayerStateTracker;
    protected layers = new Map<string, OL.Layer>();
    protected filteredFeatures = new WeakMap<
        OL.VectorLayer<OL.VectorSource>,
        Set<OL.Feature<OL.Geometry>>
    >();
    #baseMap!: OL.Layer;
    #homeInfo: MapTypes.HomeInfo;
    #attributionControl?: OL.Attribution;
    #layerLoadErrors = new Map<string, MapTypes.LayerLoadError>();

    /**
     * Creates an LibMap wrapper around a new OL map instance.
     * @param config Map construction options.
     */
    constructor(config: MapTypes.MapConfig) {
        super();

        this.olMap = new OL.Map({
            view: this.#createView(config),
            controls: OL.defaultControls({ zoom: config.zoomControl ?? true }),
        });
        this.#attributionControl = this.olMap
            .getControls()
            .getArray()
            .find((control) => control instanceof OL.Attribution) as
            OL.Attribution | undefined;
        this.#homeInfo = {
            center: config.center!,
            zoom: config.zoom ?? MapDefaults.HOME_ZOOM,
        };

        this.layerStateTracker = new LayerStateTracker(this.olMap);
        this.setBaseMap(new OL.TileLayer({ source: new OL.OSM(), zIndex: 0 }));
        this.#forwardTrackerEvents();
        this.#forwardViewChanges();
    }

    /** The view of the map: its projection, where it starts and how far it can go. */
    #createView(config: MapTypes.MapConfig): OL.View {
        const projection = config.projection ?? 'EPSG:3857';
        const center = config.center
            ? (OL.fromLonLat(config.center, projection) as [number, number])
            : (MapDefaults.HOME_CENTER as [number, number]);
        const extent = OL.transformExtent(
            config.extent ?? MapDefaults.CANADA_EXTENT,
            'EPSG:4326',
            projection
        ) as OL.Extent;

        return new OL.View({
            projection,
            center,
            zoom: config.zoom,
            extent,
            constrainOnlyCenter: config.constrainOnlyCenter,
            minZoom: config.minZoom,
            maxZoom: config.maxZoom,
        });
    }

    /** What the layer tracker tells (busy, idle, a layer loaded or failed) is the map's own events. */
    #forwardTrackerEvents(): void {
        this.layerStateTracker.on('busy', (e) => {
            this.emit('busy', e);
        });
        this.layerStateTracker.on('idle', (e) => {
            this.emit('idle', e);
        });
        this.layerStateTracker.on('layerLoadError', (e) => {
            const { layer } = e as { layer: OL.Layer };
            const layerId = layer.get('id');
            if (typeof layerId !== 'string') return;

            const error = this.#recordLayerLoadError(layerId);
            this.emit('layer:loaderror', { layerId, error });
        });
        this.layerStateTracker.on('layerLoadSuccess', (e) => {
            const layer = (e as { layer: OL.Layer }).layer;
            const layerId = layer.get('id');
            if (typeof layerId !== 'string') return;

            if (this.#layerLoadErrors.delete(layerId)) {
                this.#emitLayerLoadErrorsChanged();
            }
            this.emit('layer:loadsuccess', { layerId });
        });
    }

    /**
     * The zoom and the centre of the view, as they change (a zoom that is
     * animated changes at every frame), and the size of the map (the zoom it
     * can reach depends on it), are the map's own `viewchange` event.
     */
    #forwardViewChanges(): void {
        const onChange = (): void => {
            this.emit('viewchange', {});
        };

        this.olMap
            .getView()
            .on(['change:resolution', 'change:center'], onChange);
        this.olMap.on('change:size', onChange);
    }

    /** Returns a snapshot of the current layer-load errors. */
    getLayerLoadErrors(): MapTypes.LayerLoadError[] {
        return Array.from(this.#layerLoadErrors.values());
    }

    /** Has the source of the layer forget what it has, so that it asks for it again. */
    retryLayer(id: string): void {
        this.getLayer(id).getSource()?.refresh();
    }

    #recordLayerLoadError(layerId: string): MapTypes.LayerLoadError {
        const existingError = this.#layerLoadErrors.get(layerId);
        if (existingError) return existingError;

        const error = { layerId };
        this.#layerLoadErrors.set(layerId, error);
        this.#emitLayerLoadErrorsChanged();
        return error;
    }

    #emitLayerLoadErrorsChanged(): void {
        this.emit('layerLoadErrorsChanged', {
            errors: this.getLayerLoadErrors(),
        });
    }

    /**
     * Binds the OL map canvas to the given element, or releases it when `null`.
     */
    protected setTarget(target: HTMLElement | null): void {
        this.olMap.setTarget(target ?? undefined);
    }

    getTarget(): HTMLElement {
        return this.olMap.getTarget() as HTMLElement;
    }

    /**
     * Sets the base map layer, replacing any existing base map.
     */
    setBaseMap(layer: OL.Layer): void {
        if (this.#baseMap) {
            this.layerStateTracker.untrack(this.#baseMap);
            this.olMap.removeLayer(this.#baseMap);
        }

        layer.set('id', 'base-map');
        this.#baseMap = layer;
        this.olMap.getLayers().insertAt(0, layer);
        this.layerStateTracker.track(layer);
    }

    /**
     * Shows or hides the OpenLayers attribution control without recreating the map.
     *
     * @param visible Whether the attribution control should be visible.
     */
    showAttribution(visible: boolean): void {
        if (!this.#attributionControl) return;

        const isVisible = this.#attributionControl.getMap() !== null;

        if (visible && !isVisible) {
            this.olMap.addControl(this.#attributionControl);
        } else if (!visible && isVisible) {
            this.olMap.removeControl(this.#attributionControl);
        }
    }

    /**
     * Adds the scale line of OpenLayers to the map: a bar that says how far
     * across it is.
     *
     * @returns A subscription that takes the scale line off the map.
     */
    addScaleLine(options: MapTypes.ScaleLineOptions = {}): Subscription {
        const { units = 'metric', minWidth, maxWidth } = options;
        const control = new OL.ScaleLine({ units, minWidth, maxWidth });
        this.olMap.addControl(control);

        return { remove: () => this.olMap.removeControl(control) };
    }

    /**
     * Adds an OL layer to the map.
     */
    addLayer(
        layer: OL.Layer,
        id: string,
        options: MapTypes.AddLayerOptions = {}
    ): void {
        const { index = 1, track = false } = options;

        if (this.layers.has(id)) {
            throw new Error(`Layer "${id}" is already on the map.`);
        }
        layer.set('id', id);
        this.layers.set(id, layer);
        this.olMap.getLayers().insertAt(index, layer);
        this.emit('layer:added', { layer });
        if (track) {
            this.layerStateTracker.track(layer);
        }
    }

    /**
     * Removes an OL layer from the map by its ID.
     */
    removeLayer(id: string): void {
        const layer = this.getLayer(id);
        this.olMap.removeLayer(layer);
        this.layers.delete(id);
        this.layerStateTracker.untrack(layer);
        this.emit('layer:removed', { layer });
    }

    /**
     * Returns the OL layer associated with the given ID.
     * Throws an error if the layer is not found.
     */
    getLayer(id: string): OL.Layer {
        const layer = this.layers.get(id);

        if (!layer) {
            throw new Error(`Layer "${id}" is not found on the map.`);
        }

        return layer;
    }

    /**
     * Loads a layer by its ID, returning a promise that resolves when the layer is loaded.
     * Throws an error if the layer is not found.
     */
    loadLayer(id: string): Promise<void> {
        const layer = this.getLayer(id);
        return this.layerStateTracker.loadLayer(layer);
    }

    createVectorLayer(
        id: string,
        options: OL.VectorLayerOptions,
        track = false
    ): OL.VectorLayer {
        const layer = new OL.VectorLayer({
            ...options,
            source: options.source ?? new OL.VectorSource(),
        });

        this.addLayer(layer, id, { index: 1, track });

        return layer;
    }

    /** A `DrawTools` with its own layer, styled and sized by `options`. */
    createDrawTools(options: DrawToolsOptions = {}): DrawTools {
        return new DrawTools(this.olMap, options);
    }

    /**
     * Applies a filter function to a layer's renderer, hiding features that do not pass the filter.
     */
    async applyLayerRendererFilter(
        params: MapTypes.LayerRendererFilter
    ): Promise<void> {
        const layerId = params.layerId;
        const filterFn = params.filterFn!;

        const layer = this.getLayer(layerId)! as OL.VectorLayer;

        await this.layerStateTracker.loadLayer(layer);

        const source = layer.getSource()!;

        const hiddenStyle = new OL.Style({});
        const filtered = new Set<OL.Feature<OL.Geometry>>();

        source.getFeatures().forEach((feature) => {
            const visible = filterFn(feature);

            feature.setStyle(visible ? undefined : hiddenStyle);

            if (!visible) {
                filtered.add(feature);
            }
        });

        this.filteredFeatures.set(layer, filtered);
    }

    /**
     * Resets the renderer filter for a layer, restoring all features to their default styles.
     */
    resetLayerRendererFilter(layerId: string): void {
        const layer = this.getLayer(layerId)! as OL.VectorLayer;

        const filtered = this.filteredFeatures.get(layer)!;

        if (!filtered) return;

        filtered.forEach((feature) => {
            feature.setStyle(undefined);
        });

        this.filteredFeatures.delete(layer);
    }

    /**
     * Performs a hit test at the given pixel coordinates, returning a map of
     * layer id to the features found at that pixel for that layer.
     */
    hitTest(
        pixel: [number, number],
        targetLayerIds?: string[]
    ): Map<string, OL.FeatureLike[]> {
        const results = new Map<string, OL.FeatureLike[]>();

        for (const id of targetLayerIds ?? this.layers.keys()) {
            const layer = this.layers.get(id);
            if (!layer) continue;

            const features: OL.FeatureLike[] = [];

            this.olMap.forEachFeatureAtPixel(
                pixel,
                (feature) => {
                    if (
                        layer instanceof OL.VectorLayer &&
                        this.filteredFeatures
                            .get(layer)
                            ?.has(feature as OL.Feature<OL.Geometry>)
                    ) {
                        return;
                    }

                    features.push(feature);
                },
                { layerFilter: (l) => l === layer }
            );

            results.set(id, features);
        }

        return results;
    }

    /**
     * Fits the map view to a map-projected extent.
     */
    zoomToExtent(
        extent: MapTypes.MapExtent,
        options: {
            maxZoom?: number;
            padding?: [number, number, number, number];
            duration?: number;
        } = {}
    ): void {
        const view = this.olMap.getView();
        view.cancelAnimations();
        view.fit(extent, {
            maxZoom: options.maxZoom ?? 14,
            duration: options.duration ?? 1000,
            padding: options.padding ?? [24, 24, 24, 24],
        });
    }

    /**
     * Zooms to the initial home position and zoom level.
     **/
    zoomToHome(): void {
        const home = this.#homeInfo!;

        this.zoomTo(home.center[0], home.center[1], home.zoom);
    }

    /**
     * Zooms to specified coordinates
     */
    zoomTo(longitude: number, latitude: number, zoom: number = 14): void {
        const view = this.olMap.getView();
        view.cancelAnimations();
        view.animate({
            center: OL.fromLonLat([longitude, latitude]),
            zoom: zoom,
            duration: 1000,
        });
    }

    /** How zoomed in the map is now. */
    getZoom(): number {
        return this.olMap.getView().getZoom() ?? 0;
    }

    /** Sets the zoom at once, cutting short an animation that was going on. */
    setZoom(zoom: number): void {
        const view = this.olMap.getView();
        view.cancelAnimations();
        view.setZoom(zoom);
    }

    /**
     * Zooms in or out by `delta` levels, with an animation, as the zoom buttons
     * of OpenLayers do: the view stops at the zoom it can reach.
     */
    zoomBy(delta: number): void {
        const view = this.olMap.getView();
        const zoom = view.getZoom();
        if (zoom === undefined) return;

        view.cancelAnimations();
        view.animate({
            zoom: view.getConstrainedZoom(zoom + delta) ?? zoom,
            duration: 250,
        });
    }

    /**
     * The least and the most the view can zoom. The view keeps the map inside
     * its extent, which stops it zooming out sooner than the range it was made
     * with, and by how much depends on the size of the map: this is the zoom
     * that can really be reached.
     */
    getZoomRange(): MapTypes.ZoomRange {
        const view = this.olMap.getView();
        const reachable = (zoom: number): number =>
            view.getConstrainedZoom(zoom) ?? zoom;

        return {
            min: reachable(view.getMinZoom()),
            max: reachable(view.getMaxZoom()),
        };
    }

    /**
     * Subscribe to a LibMap event or any native OL map event.
     */
    #subscribe(
        event: string,
        handler: (payload: object) => void,
        once: boolean
    ): Subscription {
        if (OlLibMap.#EVENTS.has(event)) {
            return once
                ? super.once(
                      event as keyof MapTypes.LibMapEvents & string,
                      handler
                  )
                : super.on(
                      event as keyof MapTypes.LibMapEvents & string,
                      handler
                  );
        }

        const key = once
            ? this.olMap.once(event as never, handler)
            : this.olMap.on(event as never, handler);

        return {
            remove: () => OL.unByKey(key as OL.EventsKey),
        };
    }

    /**
     * Subscribe to a LibMap event or any native OL map event through a single API.
     * Own events (`layer:added`, `layer:removed`) are typed; all other strings are forwarded to OL.
     */
    override on<K extends keyof MapTypes.LibMapEvents & string>(
        event: K,
        handler: (payload: MapTypes.LibMapEvents[K]) => void
    ): Subscription;
    override on(
        event: string,
        handler: (payload: object) => void
    ): Subscription;
    override on(
        event: string,
        handler: (payload: object) => void
    ): Subscription {
        return this.#subscribe(event, handler, false);
    }

    /**
     * Subscribe to an event exactly once. Own events are typed; all other strings are forwarded to OL.
     * Cancel before the event fires by calling `Subscription.remove()` on the returned value.
     */
    override once<K extends keyof MapTypes.LibMapEvents & string>(
        event: K,
        handler: (payload: MapTypes.LibMapEvents[K]) => void
    ): Subscription;
    override once(
        event: string,
        handler: (payload: object) => void
    ): Subscription;
    override once(
        event: string,
        handler: (payload: object) => void
    ): Subscription {
        return this.#subscribe(event, handler, true);
    }

    getProjection(): OL.Projection {
        return this.olMap.getView().getProjection();
    }
}

export { OlLibMap };
