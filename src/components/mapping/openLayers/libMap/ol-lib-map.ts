import 'ol/ol.css';
import * as OL from '../ol-imports';
import { LayerStateTracker } from '../layerStateTracker/ol-layer-state-tracker';
import {
    BASE_MAP_ID,
    DEFAULT_FIT_MAX_ZOOM,
    DEFAULT_FIT_PADDING,
    DEFAULT_ZOOM_TO_ZOOM,
    GO_TO_DURATION_MS,
    OWN_EVENTS,
    ZOOM_BY_DURATION_MS,
} from './ol-lib-map.constants';
import { DrawTools } from '../drawTools/draw-tools';
import type { DrawToolsOptions } from '../drawTools/draw-tools.types';
import { BaseLibMap } from '../../base-lib-map';
import * as MapDefaults from '../../map-defaults';
import type * as MapTypes from '../../map.types';
import type { Subscription } from '@/components';

/**
 * The OpenLayers implementation of `LibMap`: the map that the widgets and the
 * application talk to, so that none of them needs to know the engine.
 *
 * - **Layers** are put on the map with an id (`addLayer()`, `createVectorLayer()`),
 *   found and removed by it, and sit above the base map (`setBaseMap()`). A layer
 *   added with `track` is followed: the map says when it is `busy` (something is
 *   loading) and `idle`, when a layer loaded (`layerLoadSuccess`) or failed
 *   (`layerLoadError`), and it keeps the list of failures (`getLayerLoadErrors()`,
 *   `layerLoadErrorsChanged`). `retryLayer()` asks a layer for its data again.
 * - **Features** of a vector layer can be hidden by a filter
 *   (`applyLayerRendererFilter()`) and found at a pixel (`hitTest()`).
 * - **The view**: `zoomTo()`, `zoomToHome()`, `zoomToExtent()`, `zoomBy()` and
 *   `setZoom()`, and the `viewChanged` event for whoever follows what the map shows.
 * - **Events**: `on()` and `once()` take the events of the map (typed, in
 *   `LibMapEvents`) and, for any other name, those of OpenLayers.
 *
 * It is not drawn until it is mounted (see `BaseLibMap`). A subclass, such as the
 * map of an application, reaches OpenLayers through `olMap`, the layers by id
 * through `layers` and what they load through `layerStateTracker`.
 *
 * ```typescript
 * const map = new OlLibMap({ center: [-75.7, 45.4], zoom: 8 });
 * map.mount('#map');
 * map.on('viewChanged', () => console.log(map.getZoom()));
 * ```
 */
class OlLibMap extends BaseLibMap implements MapTypes.LibMap {
    /** The map of OpenLayers, for a subclass that needs the engine. */
    protected olMap: OL.Map;

    /** What follows what the layers load. */
    protected layerStateTracker: LayerStateTracker;

    /** The layers put on the map with an id, by that id (not the base map). */
    protected layers = new Map<string, OL.Layer>();

    /** The features each vector layer hides because they do not pass its filter. */
    protected filteredFeatures = new WeakMap<
        OL.VectorLayer<OL.VectorSource>,
        Set<OL.Feature<OL.Geometry>>
    >();

    /** The layer under all the others. */
    #baseMap!: OL.Layer;

    /** Where `zoomToHome()` goes back to. */
    #homeInfo: MapTypes.HomeInfo;

    /** The attribution control of OpenLayers, to show or hide it. */
    #attributionControl?: OL.Attribution;

    /** The layers that failed to load, by `id`. */
    #layerLoadErrors = new Map<string, MapTypes.LayerLoadError>();

    /**
     * Makes an OpenLayers map from `config`. Its home view is `center` and `zoom`
     * (or the defaults): what `zoomToHome()` goes back to.
     *
     * @param config - Map construction options.
     */
    constructor(config: MapTypes.MapConfig) {
        super();

        const home: MapTypes.HomeInfo = {
            center:
                config.center ?? (MapDefaults.HOME_CENTER as [number, number]),
            zoom: config.zoom ?? MapDefaults.HOME_ZOOM,
        };

        this.olMap = new OL.Map({
            view: this.#createView(config, home),
            controls: OL.defaultControls({ zoom: config.zoomControl ?? true }),
        });
        this.#attributionControl = this.olMap
            .getControls()
            .getArray()
            .find((control) => control instanceof OL.Attribution) as
            OL.Attribution | undefined;
        this.#homeInfo = home;

        this.layerStateTracker = new LayerStateTracker(this.olMap);
        this.setBaseMap(new OL.TileLayer({ source: new OL.OSM(), zIndex: 0 }));
        this.#forwardTrackerEvents();
        this.#forwardViewChanges();
    }

    /**
     * The view of the map: its projection, where it starts (home) and how far it can go.
     *
     * @param config - Map construction options.
     * @param home - Where the view starts.
     * @returns The view.
     */
    #createView(config: MapTypes.MapConfig, home: MapTypes.HomeInfo): OL.View {
        const projection = config.projection ?? MapDefaults.PROJECTION;
        const extent = OL.transformExtent(
            config.extent ?? MapDefaults.CANADA_EXTENT,
            'EPSG:4326',
            projection
        ) as OL.Extent;

        return new OL.View({
            projection,
            center: OL.fromLonLat(home.center, projection),
            zoom: home.zoom,
            extent,
            constrainOnlyCenter: config.constrainOnlyCenter,
            minZoom: config.minZoom,
            maxZoom: config.maxZoom,
        });
    }

    /** What the layer tracker tells (busy, idle, a layer loaded or failed) is the map's own events. */
    #forwardTrackerEvents(): void {
        this.layerStateTracker.on('busy', this.#onBusy);
        this.layerStateTracker.on('idle', this.#onIdle);
        this.layerStateTracker.on('layerLoadError', this.#onLayerLoadError);
        this.layerStateTracker.on('layerLoadSuccess', this.#onLayerLoadSuccess);
    }

    /**
     * The tracker says something is loading: the map says it.
     *
     * @param payload - What the tracker sent with the event.
     */
    #onBusy = (payload: object): void => {
        this.emit('busy', payload);
    };

    /**
     * The tracker says nothing is loading: the map says it.
     *
     * @param payload - What the tracker sent with the event.
     */
    #onIdle = (payload: object): void => {
        this.emit('idle', payload);
    };

    /**
     * A layer that has an id failed: it goes in the list, and the map says so.
     *
     * @param payload - What the tracker sent: the layer.
     */
    #onLayerLoadError = (payload: object): void => {
        const { layer } = payload as { layer: OL.Layer };
        const layerId = layer.get('id');
        if (typeof layerId !== 'string') return;

        const error = this.#recordLayerLoadError(layerId);
        this.emit('layerLoadError', { layerId, error });
    };

    /**
     * A layer that has an id loaded: its failure, if it had one, is over.
     *
     * @param payload - What the tracker sent: the layer.
     */
    #onLayerLoadSuccess = (payload: object): void => {
        const { layer } = payload as { layer: OL.Layer };
        const layerId = layer.get('id');
        if (typeof layerId !== 'string') return;

        if (this.#layerLoadErrors.delete(layerId)) {
            this.#emitLayerLoadErrorsChanged();
        }
        this.emit('layerLoadSuccess', { layerId });
    };

    /**
     * The zoom and the centre of the view, as they change (a zoom that is
     * animated changes at every frame), and the size of the map (the zoom it
     * can reach depends on it), are the map's own `viewChanged` event.
     */
    #forwardViewChanges(): void {
        this.olMap
            .getView()
            .on(['change:resolution', 'change:center'], this.#onViewChange);
        this.olMap.on('change:size', this.#onViewChange);
    }

    /** The view changed: the map says `viewChanged`. */
    #onViewChange = (): void => {
        this.emit('viewChanged', {});
    };

    /** @returns A snapshot of the current layer-load errors. */
    getLayerLoadErrors(): MapTypes.LayerLoadError[] {
        return Array.from(this.#layerLoadErrors.values());
    }

    /**
     * Makes the source of the layer forget what it has, so that it asks for it again.
     *
     * @param id - The `id` of the layer. Throws if there is none.
     */
    retryLayer(id: string): void {
        this.getLayer(id).getSource()?.refresh();
    }

    /**
     * Notes that a layer failed to load. A layer that is already in the list is not added again.
     *
     * @param layerId - The `id` of the layer.
     * @returns The error of that layer.
     */
    #recordLayerLoadError(layerId: string): MapTypes.LayerLoadError {
        const existingError = this.#layerLoadErrors.get(layerId);
        if (existingError) return existingError;

        const error = { layerId };
        this.#layerLoadErrors.set(layerId, error);
        this.#emitLayerLoadErrorsChanged();
        return error;
    }

    /** Says that the list of layers that failed changed, with the list. */
    #emitLayerLoadErrorsChanged(): void {
        this.emit('layerLoadErrorsChanged', {
            errors: this.getLayerLoadErrors(),
        });
    }

    /**
     * Binds the OL map canvas to the given element, or releases it when `null`.
     *
     * @param target - The element the canvas goes in, or `null` to release it.
     */
    protected setTarget(target: HTMLElement | null): void {
        this.olMap.setTarget(target ?? undefined);
    }

    /** @returns The element the map is drawn in. */
    getTarget(): HTMLElement {
        return this.olMap.getTarget() as HTMLElement;
    }

    /**
     * Releases everything the map holds: it is taken out of the page
     * (`unmount()`), it stops following what the layers load and the map of
     * OpenLayers is disposed. The map is not to be used afterwards, and calling
     * this again does nothing. What was made with `createDrawTools()` is the
     * caller's: `destroy()` those first.
     */
    destroy(): void {
        this.unmount();
        this.layerStateTracker.dispose();
        this.olMap.dispose();
    }

    /**
     * Sets the base map layer, replacing any existing base map.
     *
     * @param layer - The new base map.
     */
    setBaseMap(layer: OL.Layer): void {
        if (this.#baseMap) {
            this.layerStateTracker.untrack(this.#baseMap);
            this.olMap.removeLayer(this.#baseMap);
        }

        layer.set('id', BASE_MAP_ID);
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
     * @param options - The units and the width of the bar.
     * @returns A subscription that takes the scale line off the map.
     */
    addScaleLine(options: MapTypes.ScaleLineOptions = {}): Subscription {
        const { units = 'metric', minWidth, maxWidth } = options;
        const control = new OL.ScaleLine({ units, minWidth, maxWidth });
        this.olMap.addControl(control);

        return { remove: () => this.olMap.removeControl(control) };
    }

    /**
     * Puts a layer on the map as `id`, which has to be new (it throws if the id
     * is taken). It goes at `options.index`, 1 by default: over the base map,
     * which is at 0. With `options.track` the map follows what the layer loads
     * (`busy`, `idle`, `layerLoadSuccess`, `layerLoadError`).
     *
     * @param layer - The layer.
     * @param id - The `id` of the layer; it has to be new.
     * @param options - Where it goes (`index`) and whether the map follows what it loads (`track`).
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
        this.emit('layerAdded', { layer });
        if (track) {
            this.layerStateTracker.track(layer);
        }
    }

    /**
     * Takes a layer off the map, stops following what it loads and forgets its
     * load error, if it had one. Throws if there is no layer with that `id`.
     *
     * @param id - The `id` of the layer.
     */
    removeLayer(id: string): void {
        const layer = this.getLayer(id);
        this.olMap.removeLayer(layer);
        this.layers.delete(id);
        this.layerStateTracker.untrack(layer);
        if (this.#layerLoadErrors.delete(id)) {
            this.#emitLayerLoadErrorsChanged();
        }
        this.emit('layerRemoved', { layer });
    }

    /**
     * Returns the OL layer associated with the given ID.
     * Throws an error if the layer is not found.
     *
     * @param id - The `id` of the layer.
     * @returns The layer.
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
     *
     * @param id - The `id` of the layer.
     * @returns A promise that resolves when the layer has loaded.
     */
    loadLayer(id: string): Promise<void> {
        const layer = this.getLayer(id);
        return this.layerStateTracker.loadLayer(layer);
    }

    /**
     * Makes a vector layer (with an empty source if `options` has none) and puts
     * it on the map as `id`, at index 1, as `addLayer()` does. With `track` the
     * map follows what it loads.
     *
     * @param id - The `id` of the layer; it has to be new.
     * @param options - The options of the layer of OpenLayers.
     * @param track - Whether the map follows what the layer loads.
     * @returns The layer.
     */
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

    /**
     * A `DrawTools` with its own layer, styled and sized by `options`.
     *
     * @param options - How the tools look and what they can do.
     * @returns The tools. Whoever makes them `destroy()`s them.
     */
    createDrawTools(options: DrawToolsOptions = {}): DrawTools {
        return new DrawTools(this.olMap, options);
    }

    /**
     * Applies a filter function to a layer's renderer, hiding features that do not pass the filter.
     *
     * @param params - The `layerId` and the `filterFn`, which says whether a feature is shown.
     */
    async applyLayerRendererFilter(
        params: MapTypes.LayerRendererFilter
    ): Promise<void> {
        const { layerId, filterFn } = params;

        const layer = this.getLayer(layerId) as OL.VectorLayer;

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
     *
     * @param layerId - The `id` of the layer.
     */
    resetLayerRendererFilter(layerId: string): void {
        const layer = this.getLayer(layerId) as OL.VectorLayer;

        const filtered = this.filteredFeatures.get(layer);
        if (!filtered) return;

        filtered.forEach((feature) => {
            feature.setStyle(undefined);
        });

        this.filteredFeatures.delete(layer);
    }

    /**
     * Performs a hit test at the given pixel coordinates, returning a map of
     * layer id to the features found at that pixel for that layer.
     *
     * @param pixel - The pixel of the map: `[x, y]`.
     * @param targetLayerIds - The layers to look in; all the layers by default.
     * @returns The features, by the `id` of their layer. The ones a filter hides are left out.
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
     *
     * @param extent - The extent, in the projection of the map.
     * @param options - The most it zooms in, how long it takes, and the padding.
     */
    zoomToExtent(
        extent: MapTypes.MapExtent,
        options: MapTypes.ZoomToExtentOptions = {}
    ): void {
        const view = this.olMap.getView();
        view.cancelAnimations();
        view.fit(extent, {
            maxZoom: options.maxZoom ?? DEFAULT_FIT_MAX_ZOOM,
            duration: options.duration ?? GO_TO_DURATION_MS,
            padding: options.padding ?? DEFAULT_FIT_PADDING,
        });
    }

    /** Zooms to the initial home position and zoom level. */
    zoomToHome(): void {
        const home = this.#homeInfo;

        this.zoomTo(home.center[0], home.center[1], home.zoom);
    }

    /**
     * Moves the view to a place, in longitude and latitude, with a one second
     * animation (it cuts short one that was going on). The zoom is 14 unless
     * `zoom` says another.
     *
     * @param longitude - The longitude of the place.
     * @param latitude - The latitude of the place.
     * @param zoom - The zoom to end at.
     */
    zoomTo(
        longitude: number,
        latitude: number,
        zoom: number = DEFAULT_ZOOM_TO_ZOOM
    ): void {
        const view = this.olMap.getView();
        view.cancelAnimations();
        view.animate({
            center: OL.fromLonLat([longitude, latitude], this.getProjection()),
            zoom: zoom,
            duration: GO_TO_DURATION_MS,
        });
    }

    /** @returns How zoomed in the map is now. */
    getZoom(): number {
        return this.olMap.getView().getZoom() ?? 0;
    }

    /**
     * Sets the zoom at once, cutting short an animation that was going on.
     *
     * @param zoom - The zoom.
     */
    setZoom(zoom: number): void {
        const view = this.olMap.getView();
        view.cancelAnimations();
        view.setZoom(zoom);
    }

    /**
     * Zooms in or out by `delta` levels, with an animation, as the zoom buttons
     * of OpenLayers do: the view stops at the zoom it can reach.
     *
     * @param delta - How many levels; negative zooms out.
     */
    zoomBy(delta: number): void {
        const view = this.olMap.getView();
        const zoom = view.getZoom();
        if (zoom === undefined) return;

        view.cancelAnimations();
        view.animate({
            zoom: view.getConstrainedZoom(zoom + delta) ?? zoom,
            duration: ZOOM_BY_DURATION_MS,
        });
    }

    /**
     * The least and the most the view can zoom. The view keeps the map inside
     * its extent, which stops it zooming out sooner than the range it was made
     * with, and by how much depends on the size of the map: this is the zoom
     * that can really be reached.
     *
     * @returns The least and the most zoom.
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
     *
     * @param event - The name of the event.
     * @param handler - What to call with it.
     * @param once - `true` to listen only to the first time.
     * @returns A subscription that stops listening.
     */
    #subscribe(
        event: string,
        handler: (payload: object) => void,
        once: boolean
    ): Subscription {
        if (OWN_EVENTS.has(event)) {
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
     * The events of the map (`LibMapEvents`) are typed; all other strings are forwarded to OL.
     *
     * @param event - The name of the event.
     * @param handler - What to call with it.
     * @returns A subscription that stops listening.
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
     * Subscribe to an event exactly once. The events of the map are typed; all other strings are forwarded to OL.
     * Cancel before the event fires by calling `Subscription.remove()` on the returned value.
     *
     * @param event - The name of the event.
     * @param handler - What to call with it.
     * @returns A subscription that stops listening.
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

    /** @returns The projection of the view: the one the coordinates of the map are in. */
    getProjection(): OL.Projection {
        return this.olMap.getView().getProjection();
    }
}

export { OlLibMap };
