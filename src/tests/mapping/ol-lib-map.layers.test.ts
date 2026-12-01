// @vitest-environment jsdom
import TileLayer from 'ol/layer/Tile.js';
import VectorLayer from 'ol/layer/Vector.js';
import OSM from 'ol/source/OSM.js';
import VectorSource from 'ol/source/Vector.js';
import XYZ from 'ol/source/XYZ.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import { OlLibMap } from '@/components/mapping';

beforeEach(stubResizeObserver);

afterEach(() => {
    vi.unstubAllGlobals();
});

/** A map that says what is on it. */
class ProbeMap extends OlLibMap {
    /** The layers of the map, from the bottom. */
    stack(): Array<TileLayer | VectorLayer> {
        return this.olMap.getLayers().getArray() as Array<
            TileLayer | VectorLayer
        >;
    }

    /** The ids of the layers of the map, from the bottom. */
    ids(): unknown[] {
        return this.stack().map((layer) => layer.get('id'));
    }
}

const create = (): ProbeMap =>
    new ProbeMap({ center: [-106.3468, 56.1304], zoom: 4 });

const vectorLayer = (): VectorLayer<VectorSource> =>
    new VectorLayer({ source: new VectorSource() });

describe('OlLibMap layers', () => {
    describe('retryLayer()', () => {
        it('has the source of the layer ask for what it has again', () => {
            const map = create();
            const source = new XYZ({ url: 'https://example.test/{z}/{x}/{y}' });
            const refresh = vi.spyOn(source, 'refresh');
            map.addLayer(new TileLayer({ source }), 'railways');

            map.retryLayer('railways');

            expect(refresh).toHaveBeenCalledTimes(1);
        });

        it('does nothing to the other layers', () => {
            const map = create();
            const retried = new XYZ({
                url: 'https://example.test/a/{z}/{x}/{y}',
            });
            const other = new XYZ({
                url: 'https://example.test/b/{z}/{x}/{y}',
            });
            const refreshOther = vi.spyOn(other, 'refresh');
            map.addLayer(new TileLayer({ source: retried }), 'a');
            map.addLayer(new TileLayer({ source: other }), 'b');

            map.retryLayer('a');

            expect(refreshOther).not.toHaveBeenCalled();
        });

        it('is fine with a layer that has no source', () => {
            const map = create();
            map.addLayer(new TileLayer(), 'empty');

            expect(() => map.retryLayer('empty')).not.toThrow();
        });

        it('throws if there is no such layer', () => {
            const map = create();

            expect(() => map.retryLayer('nothing')).toThrow(
                'Layer "nothing" is not found on the map.'
            );
        });
    });

    describe('the base map', () => {
        it('is an OpenStreetMap layer at the bottom, called base-map', () => {
            const map = create();

            const [base] = map.stack();
            expect(map.ids()).toEqual(['base-map']);
            expect(base.getSource()).toBeInstanceOf(OSM);
        });

        it('is replaced by setBaseMap(), which takes the place and the name of the old one', () => {
            const map = create();
            const [old] = map.stack();
            const mine = new TileLayer({
                source: new XYZ({ url: 'https://example.test/{z}/{x}/{y}' }),
            });
            map.addLayer(vectorLayer(), 'points');

            map.setBaseMap(mine);

            expect(map.stack()).toEqual([mine, expect.anything()]);
            expect(map.stack()).not.toContain(old);
            expect(map.ids()).toEqual(['base-map', 'points']);
        });
    });

    describe('addLayer()', () => {
        it('puts the layer above the base map, and gives it its id', () => {
            const map = create();
            const layer = vectorLayer();

            map.addLayer(layer, 'points');

            expect(layer.get('id')).toBe('points');
            expect(map.ids()).toEqual(['base-map', 'points']);
        });

        it('puts a new layer just above the base map, under those that were there', () => {
            const map = create();

            map.addLayer(vectorLayer(), 'a');
            map.addLayer(vectorLayer(), 'b');

            expect(map.ids()).toEqual(['base-map', 'b', 'a']);
        });

        it('puts the layer where it is told', () => {
            const map = create();
            map.addLayer(vectorLayer(), 'a');
            map.addLayer(vectorLayer(), 'b');

            map.addLayer(vectorLayer(), 'c', { index: 2 });

            expect(map.ids()).toEqual(['base-map', 'b', 'c', 'a']);
        });

        it('throws if there is a layer with that id, and leaves the map as it was', () => {
            const map = create();
            map.addLayer(vectorLayer(), 'points');

            expect(() => map.addLayer(vectorLayer(), 'points')).toThrow(
                'Layer "points" is already on the map.'
            );
            expect(map.ids()).toEqual(['base-map', 'points']);
        });

        it('announces the layer with layerAdded', () => {
            const map = create();
            const onAdded = vi.fn();
            map.on('layerAdded', onAdded);
            const layer = vectorLayer();

            map.addLayer(layer, 'points');

            expect(onAdded).toHaveBeenCalledTimes(1);
            expect(onAdded.mock.calls[0][0].layer).toBe(layer);
        });

        it('does not follow what the layer loads unless it is told to', () => {
            const map = create();
            const onBusy = vi.fn();
            map.on('busy', onBusy);
            const followed = vectorLayer();
            const ignored = vectorLayer();

            map.addLayer(ignored, 'ignored');
            map.addLayer(followed, 'followed', { track: true });
            ignored.getSource()!.dispatchEvent('featuresloadstart');
            expect(onBusy).not.toHaveBeenCalled();

            followed.getSource()!.dispatchEvent('featuresloadstart');
            expect(onBusy).toHaveBeenCalledTimes(1);
        });
    });

    describe('getLayer()', () => {
        it('gives the layer that has the id', () => {
            const map = create();
            const layer = vectorLayer();
            map.addLayer(layer, 'points');

            expect(map.getLayer('points')).toBe(layer);
        });

        it('throws for an id that is not on the map', () => {
            expect(() => create().getLayer('nothing')).toThrow(
                'Layer "nothing" is not found on the map.'
            );
        });

        it('does not know the base map: it is not one of the layers', () => {
            expect(() => create().getLayer('base-map')).toThrow(
                'Layer "base-map" is not found on the map.'
            );
        });
    });

    describe('removeLayer()', () => {
        it('takes the layer off the map, and the id is free again', () => {
            const map = create();
            map.addLayer(vectorLayer(), 'points');

            map.removeLayer('points');

            expect(map.ids()).toEqual(['base-map']);
            expect(() => map.getLayer('points')).toThrow();
            expect(() => map.addLayer(vectorLayer(), 'points')).not.toThrow();
        });

        it('announces the layer with layerRemoved', () => {
            const map = create();
            const layer = vectorLayer();
            map.addLayer(layer, 'points');
            const onRemoved = vi.fn();
            map.on('layerRemoved', onRemoved);

            map.removeLayer('points');

            expect(onRemoved).toHaveBeenCalledTimes(1);
            expect(onRemoved.mock.calls[0][0].layer).toBe(layer);
        });

        it('stops following what the layer loads', () => {
            const map = create();
            const layer = vectorLayer();
            map.addLayer(layer, 'points', { track: true });
            const onBusy = vi.fn();
            map.on('busy', onBusy);

            map.removeLayer('points');
            layer.getSource()!.dispatchEvent('featuresloadstart');

            expect(onBusy).not.toHaveBeenCalled();
        });

        it('throws for an id that is not on the map', () => {
            expect(() => create().removeLayer('nothing')).toThrow(
                'Layer "nothing" is not found on the map.'
            );
        });
    });

    describe('createVectorLayer()', () => {
        it('makes a vector layer with a source of its own, and adds it with its id', () => {
            const map = create();

            const layer = map.createVectorLayer('points', {});

            expect(layer).toBeInstanceOf(VectorLayer);
            expect(layer.getSource()).toBeInstanceOf(VectorSource);
            expect(map.getLayer('points')).toBe(layer);
            expect(map.ids()).toEqual(['base-map', 'points']);
        });

        it('uses the source and the options it is given', () => {
            const map = create();
            const source = new VectorSource();

            const layer = map.createVectorLayer('points', {
                source,
                zIndex: 7,
            });

            expect(layer.getSource()).toBe(source);
            expect(layer.getZIndex()).toBe(7);
        });

        it('follows what the layer loads only if it is told to', () => {
            const map = create();
            const onBusy = vi.fn();
            map.on('busy', onBusy);

            const ignored = map.createVectorLayer('ignored', {});
            const followed = map.createVectorLayer('followed', {}, true);
            ignored.getSource()!.dispatchEvent('featuresloadstart');
            expect(onBusy).not.toHaveBeenCalled();

            followed.getSource()!.dispatchEvent('featuresloadstart');
            expect(onBusy).toHaveBeenCalledTimes(1);
        });
    });
});
