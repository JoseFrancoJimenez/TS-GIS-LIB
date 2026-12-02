// @vitest-environment jsdom
import Feature from 'ol/Feature.js';
import type { FeatureLike } from 'ol/Feature.js';
import type Layer from 'ol/layer/Layer.js';
import VectorLayer from 'ol/layer/Vector.js';
import Point from 'ol/geom/Point.js';
import type OLMap from 'ol/Map.js';
import VectorSource from 'ol/source/Vector.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import { OlLibMap } from '@/components/mapping';
import type { LayerStateTracker } from '@/components/mapping/openLayers/layerStateTracker/ol-layer-state-tracker';

beforeEach(stubResizeObserver);

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

/** What OpenLayers does to look for the features at a pixel. */
type FeaturesAtPixel = (
    pixel: number[],
    callback: (feature: FeatureLike) => void,
    options?: { layerFilter?: (layer: Layer) => boolean }
) => void;

/** A map that lets a test say what is at a pixel, and which layers are loaded. */
class ProbeMap extends OlLibMap {
    /** Says which features each layer has at any pixel. The pixel is not looked at. */
    putAtPixel(byLayer: Map<Layer, FeatureLike[]>): FeaturesAtPixel {
        const find: FeaturesAtPixel = (_pixel, callback, options) => {
            for (const [layer, features] of byLayer) {
                if (options?.layerFilter?.(layer)) features.forEach(callback);
            }
        };
        vi.spyOn(this.olMap, 'forEachFeatureAtPixel').mockImplementation(
            find as never
        );
        return find;
    }

    /** Takes a layer as loaded: its features are the ones it has. */
    markLoaded(layer: VectorLayer<VectorSource>): void {
        this.layerStateTracker.markLoaded(layer);
    }

    /** What follows the loads of the layers. */
    tracker(): LayerStateTracker {
        return this.layerStateTracker;
    }

    /** The map of OpenLayers. */
    openLayers(): OLMap {
        return this.olMap;
    }
}

const create = (): ProbeMap =>
    new ProbeMap({ center: [-106.3468, 56.1304], zoom: 4 });

/** A feature that is kept or not by the filters of these tests. */
const feature = (keep: boolean): Feature<Point> => {
    const made = new Feature(new Point([0, 0]));
    made.set('keep', keep);
    return made;
};

const keeps = (candidate: object): boolean =>
    (candidate as Feature).get('keep') === true;

/** A layer with a kept feature, a feature that is not and another that is kept. */
const withFeatures = (map: ProbeMap, id = 'points') => {
    const layer = map.createVectorLayer(id, {});
    const features = [feature(true), feature(false), feature(true)];
    layer.getSource()!.addFeatures(features);
    map.markLoaded(layer);
    return { layer, features, hidden: features[1] };
};

describe('OlLibMap filter', () => {
    describe('applyLayerRendererFilter()', () => {
        it('hides the features that do not pass, with a style that draws nothing', async () => {
            const map = create();
            const { features } = withFeatures(map);

            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: keeps,
            });

            const [first, second, third] = features;
            expect(first.getStyle()).toBeFalsy();
            expect(third.getStyle()).toBeFalsy();
            // A style with nothing to draw: the feature is not shown.
            expect(second.getStyle()).not.toBeFalsy();
        });

        it('shows again what the new filter lets through, when a layer is filtered again', async () => {
            const map = create();
            const { hidden } = withFeatures(map);
            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: keeps,
            });
            expect(hidden.getStyle()).not.toBeFalsy();

            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: () => true,
            });

            expect(hidden.getStyle()).toBeFalsy();
        });

        it('gives the filter each feature of the layer', async () => {
            const map = create();
            const { features } = withFeatures(map);
            const filterFn = vi.fn((_feature: object) => true);

            await map.applyLayerRendererFilter({ layerId: 'points', filterFn });

            expect(filterFn.mock.calls.map(([each]) => each)).toEqual(features);
        });

        it('waits for the layer to load', async () => {
            const map = create();
            const { layer } = withFeatures(map);
            const loadLayer = vi.spyOn(map.tracker(), 'loadLayer');

            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: keeps,
            });

            expect(loadLayer).toHaveBeenCalledWith(layer);
        });

        it('does not touch the features of the other layers', async () => {
            const map = create();
            withFeatures(map, 'points');
            const other = withFeatures(map, 'others');

            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: keeps,
            });

            expect(other.hidden.getStyle()).toBeFalsy();
        });

        it('rejects for a layer that is not on the map', async () => {
            await expect(
                create().applyLayerRendererFilter({
                    layerId: 'nothing',
                    filterFn: keeps,
                })
            ).rejects.toThrow('Layer "nothing" is not found on the map.');
        });
    });

    describe('resetLayerRendererFilter()', () => {
        it('shows again the features that the filter hid', async () => {
            const map = create();
            const { hidden } = withFeatures(map);
            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: keeps,
            });

            map.resetLayerRendererFilter('points');

            expect(hidden.getStyle()).toBeFalsy();
        });

        it('does nothing to a layer that is not filtered', () => {
            const map = create();
            withFeatures(map);

            expect(() => map.resetLayerRendererFilter('points')).not.toThrow();
        });

        it('throws for a layer that is not on the map', () => {
            expect(() => create().resetLayerRendererFilter('nothing')).toThrow(
                'Layer "nothing" is not found on the map.'
            );
        });
    });

    describe('hitTest()', () => {
        it('gives the features at the pixel, for each layer on the map', () => {
            const map = create();
            const a = withFeatures(map, 'a');
            const b = withFeatures(map, 'b');
            map.putAtPixel(
                new Map<Layer, FeatureLike[]>([
                    [a.layer, [a.features[0]]],
                    [b.layer, [b.features[0], b.features[2]]],
                ])
            );

            const found = map.hitTest([10, 10]);

            expect([...found.keys()]).toEqual(['a', 'b']);
            expect(found.get('a')).toEqual([a.features[0]]);
            expect(found.get('b')).toEqual([b.features[0], b.features[2]]);
        });

        it('has an empty list for a layer with nothing at the pixel', () => {
            const map = create();
            const a = withFeatures(map, 'a');
            map.putAtPixel(new Map<Layer, FeatureLike[]>([[a.layer, []]]));

            expect(map.hitTest([10, 10]).get('a')).toEqual([]);
        });

        it('looks only at the layers it is told to', () => {
            const map = create();
            const a = withFeatures(map, 'a');
            const b = withFeatures(map, 'b');
            map.putAtPixel(
                new Map<Layer, FeatureLike[]>([
                    [a.layer, [a.features[0]]],
                    [b.layer, [b.features[0]]],
                ])
            );

            const found = map.hitTest([10, 10], ['b']);

            expect([...found.keys()]).toEqual(['b']);
        });

        it('leaves out a layer that is not on the map', () => {
            const map = create();
            const a = withFeatures(map, 'a');
            map.putAtPixel(new Map<Layer, FeatureLike[]>([[a.layer, []]]));

            const found = map.hitTest([10, 10], ['a', 'nothing']);

            expect([...found.keys()]).toEqual(['a']);
        });

        it('asks OpenLayers for the features of one layer at a time', () => {
            const map = create();
            const a = withFeatures(map, 'a');
            const b = withFeatures(map, 'b');
            const find = vi
                .spyOn(map.openLayers(), 'forEachFeatureAtPixel')
                .mockImplementation((() => undefined) as never);

            map.hitTest([10, 10]);

            expect(find).toHaveBeenCalledTimes(2);
            const [, , first] = find.mock.calls[0];
            const [, , second] = find.mock.calls[1];
            expect(first?.layerFilter?.(a.layer)).toBe(true);
            expect(first?.layerFilter?.(b.layer)).toBe(false);
            expect(second?.layerFilter?.(b.layer)).toBe(true);
            expect(second?.layerFilter?.(a.layer)).toBe(false);
        });

        it('does not give the features that a filter hides', async () => {
            const map = create();
            const { layer, features } = withFeatures(map);
            map.putAtPixel(new Map<Layer, FeatureLike[]>([[layer, features]]));
            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: keeps,
            });

            const found = map.hitTest([10, 10]);

            expect(found.get('points')).toEqual([features[0], features[2]]);
        });

        it('gives them again once the filter is reset', async () => {
            const map = create();
            const { layer, features } = withFeatures(map);
            map.putAtPixel(new Map<Layer, FeatureLike[]>([[layer, features]]));
            await map.applyLayerRendererFilter({
                layerId: 'points',
                filterFn: keeps,
            });

            map.resetLayerRendererFilter('points');

            expect(map.hitTest([10, 10]).get('points')).toEqual(features);
        });
    });
});
