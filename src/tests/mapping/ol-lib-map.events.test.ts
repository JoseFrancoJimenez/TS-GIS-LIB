// @vitest-environment jsdom
import VectorLayer from 'ol/layer/Vector.js';
import VectorSource from 'ol/source/Vector.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import { OlLibMap } from '@/components/mapping';

beforeEach(() => {
    stubResizeObserver();
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

/** A map that lets a test reach what it is made of. */
class ProbeMap extends OlLibMap {
    /** Says something to OpenLayers, as the browser does. */
    sayToOpenLayers(event: string): void {
        this.olMap.dispatchEvent(event);
    }

    /** Follows a layer that has no id, which the map cannot tell anything about. */
    followWithoutId(layer: VectorLayer<VectorSource>): void {
        this.layerStateTracker.track(layer);
    }
}

const create = (): ProbeMap =>
    new ProbeMap({ center: [-106.3468, 56.1304], zoom: 4 });

/** A layer that the map follows, and the source it loads from. */
const followed = (map: ProbeMap, id = 'points') => {
    const layer = map.createVectorLayer(id, {}, true);
    return layer.getSource()!;
};

/** What the source of a layer says when a load starts and when it fails. */
const startsAndFails = (source: VectorSource): void => {
    source.dispatchEvent('featuresloadstart');
    source.dispatchEvent('featuresloaderror');
};

/** What the source of a layer says when a load starts and when it ends. */
const startsAndEnds = (source: VectorSource): void => {
    source.dispatchEvent('featuresloadstart');
    source.dispatchEvent('featuresloadend');
};

describe('OlLibMap events', () => {
    describe('on()', () => {
        it('follows the events of the map, with what they say', () => {
            const map = create();
            const onAdded = vi.fn();
            map.on('layerAdded', onAdded);
            const layer = new VectorLayer();

            map.addLayer(layer, 'points');

            expect(onAdded).toHaveBeenCalledWith({ layer });
        });

        it('stops following when the subscription is removed', () => {
            const map = create();
            const onAdded = vi.fn();
            map.on('layerAdded', onAdded).remove();

            map.addLayer(new VectorLayer(), 'points');

            expect(onAdded).not.toHaveBeenCalled();
        });

        it('gives any other event to OpenLayers', () => {
            const map = create();
            const onClick = vi.fn();
            map.on('singleclick', onClick);

            map.sayToOpenLayers('singleclick');

            expect(onClick).toHaveBeenCalledTimes(1);
            expect(onClick.mock.calls[0][0].type).toBe('singleclick');
        });

        it('stops following an event of OpenLayers when the subscription is removed', () => {
            const map = create();
            const onClick = vi.fn();
            map.on('singleclick', onClick).remove();

            map.sayToOpenLayers('singleclick');

            expect(onClick).not.toHaveBeenCalled();
        });

        it('does not give the events of the map to OpenLayers', () => {
            const map = create();
            const onBusy = vi.fn();
            map.on('busy', onBusy);

            map.sayToOpenLayers('busy');

            expect(onBusy).not.toHaveBeenCalled();
        });
    });

    describe('once()', () => {
        it('follows an event of the map one time', () => {
            const map = create();
            const onAdded = vi.fn();
            map.once('layerAdded', onAdded);

            map.addLayer(new VectorLayer(), 'a');
            map.addLayer(new VectorLayer(), 'b');

            expect(onAdded).toHaveBeenCalledTimes(1);
        });

        it('follows an event of OpenLayers one time', () => {
            const map = create();
            const onClick = vi.fn();
            map.once('singleclick', onClick);

            map.sayToOpenLayers('singleclick');
            map.sayToOpenLayers('singleclick');

            expect(onClick).toHaveBeenCalledTimes(1);
        });

        it('can be cancelled before the event comes', () => {
            const map = create();
            const onAdded = vi.fn();
            const onClick = vi.fn();
            map.once('layerAdded', onAdded).remove();
            map.once('singleclick', onClick).remove();

            map.addLayer(new VectorLayer(), 'a');
            map.sayToOpenLayers('singleclick');

            expect(onAdded).not.toHaveBeenCalled();
            expect(onClick).not.toHaveBeenCalled();
        });
    });

    describe('busy and idle', () => {
        it('tells when the layers it follows are loading, and when they are done', () => {
            const map = create();
            const onBusy = vi.fn();
            const onIdle = vi.fn();
            map.on('busy', onBusy);
            map.on('idle', onIdle);
            const source = followed(map);

            startsAndEnds(source);
            expect(onBusy).toHaveBeenCalledWith({
                description: 'Map is busy',
                details: null,
            });
            expect(onIdle).not.toHaveBeenCalled();

            vi.advanceTimersByTime(1);
            expect(onIdle).toHaveBeenCalledWith({
                description: 'Map is idle',
                details: null,
            });
        });
    });

    describe('layer load errors', () => {
        it('tells a layer that failed to load, and what the list of failures is now', () => {
            const map = create();
            const onError = vi.fn();
            const onErrors = vi.fn();
            map.on('layerLoadError', onError);
            map.on('layerLoadErrorsChanged', onErrors);

            startsAndFails(followed(map));

            expect(onError).toHaveBeenCalledWith({
                layerId: 'points',
                error: { layerId: 'points' },
            });
            expect(onErrors).toHaveBeenCalledWith({
                errors: [{ layerId: 'points' }],
            });
            expect(map.getLayerLoadErrors()).toEqual([{ layerId: 'points' }]);
        });

        it('tells the list changed only the first time a layer fails', () => {
            const map = create();
            const onError = vi.fn();
            const onErrors = vi.fn();
            map.on('layerLoadError', onError);
            map.on('layerLoadErrorsChanged', onErrors);
            const source = followed(map);

            startsAndFails(source);
            startsAndFails(source);

            expect(onError).toHaveBeenCalledTimes(2);
            expect(onErrors).toHaveBeenCalledTimes(1);
            expect(map.getLayerLoadErrors()).toHaveLength(1);
        });

        it('keeps one failure for each layer', () => {
            const map = create();

            startsAndFails(followed(map, 'a'));
            startsAndFails(followed(map, 'b'));

            expect(map.getLayerLoadErrors()).toEqual([
                { layerId: 'a' },
                { layerId: 'b' },
            ]);
        });

        it('takes the failure of a layer away when it loads, and tells the list changed', () => {
            const map = create();
            const onSuccess = vi.fn();
            const onErrors = vi.fn();
            map.on('layerLoadSuccess', onSuccess);
            const source = followed(map);
            startsAndFails(source);
            map.on('layerLoadErrorsChanged', onErrors);

            startsAndEnds(source);

            expect(onSuccess).toHaveBeenCalledWith({ layerId: 'points' });
            expect(onErrors).toHaveBeenCalledWith({ errors: [] });
            expect(map.getLayerLoadErrors()).toEqual([]);
        });

        it('only tells a layer loaded if it had not failed: the list does not change', () => {
            const map = create();
            const onSuccess = vi.fn();
            const onErrors = vi.fn();
            map.on('layerLoadSuccess', onSuccess);
            map.on('layerLoadErrorsChanged', onErrors);

            startsAndEnds(followed(map));

            expect(onSuccess).toHaveBeenCalledTimes(1);
            expect(onErrors).not.toHaveBeenCalled();
        });

        it('gives a copy of the list: changing it does not change the map', () => {
            const map = create();
            startsAndFails(followed(map));

            map.getLayerLoadErrors().pop();

            expect(map.getLayerLoadErrors()).toHaveLength(1);
        });

        it('has nothing to say about a layer that has no id', () => {
            const map = create();
            const onError = vi.fn();
            const onSuccess = vi.fn();
            map.on('layerLoadError', onError);
            map.on('layerLoadSuccess', onSuccess);
            const layer = new VectorLayer({ source: new VectorSource() });
            map.followWithoutId(layer);

            startsAndFails(layer.getSource()!);
            startsAndEnds(layer.getSource()!);

            expect(onError).not.toHaveBeenCalled();
            expect(onSuccess).not.toHaveBeenCalled();
            expect(map.getLayerLoadErrors()).toEqual([]);
        });
    });

    describe('removing a layer that failed to load', () => {
        it('takes its failure away, and tells the list changed', () => {
            const map = create();
            startsAndFails(followed(map));
            const onErrors = vi.fn();
            map.on('layerLoadErrorsChanged', onErrors);

            map.removeLayer('points');

            expect(onErrors).toHaveBeenCalledWith({ errors: [] });
            expect(map.getLayerLoadErrors()).toEqual([]);
        });

        it('keeps the failures of the other layers', () => {
            const map = create();
            startsAndFails(followed(map, 'a'));
            startsAndFails(followed(map, 'b'));

            map.removeLayer('a');

            expect(map.getLayerLoadErrors()).toEqual([{ layerId: 'b' }]);
        });

        it('does not touch the list if the layer had not failed', () => {
            const map = create();
            followed(map);
            const onErrors = vi.fn();
            map.on('layerLoadErrorsChanged', onErrors);

            map.removeLayer('points');

            expect(onErrors).not.toHaveBeenCalled();
        });
    });
});
