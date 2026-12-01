// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import type { MapConfig } from '@/components/mapping/map.types';
import { OlLibMap } from '@/components/mapping/openLayers/olLibMap';

beforeEach(stubResizeObserver);

afterEach(() => {
    vi.unstubAllGlobals();
});

const create = (config: MapConfig = {}): AnimatedMap =>
    new AnimatedMap({ center: [-106.3468, 56.1304], zoom: 4, ...config });

/** A map whose size can be changed, as a window does. */
class ResizableMap extends OlLibMap {
    resize(size: [number, number]): void {
        this.olMap.setSize(size);
    }
}

/** A map that lets a test watch its view. */
class AnimatedMap extends OlLibMap {
    /** The zoom each animation of the view is sent to, and how long it takes. */
    watchAnimations(): { zoom: number; duration: number }[] {
        const animations: { zoom: number; duration: number }[] = [];
        const view = this.olMap.getView();
        const animate = view.animate.bind(view);
        view.animate = ((options: { zoom: number; duration: number }) => {
            animations.push({ zoom: options.zoom, duration: options.duration });
            animate(options);
        }) as typeof view.animate;
        return animations;
    }
}

describe('OlLibMap view', () => {
    describe('getZoom() and setZoom()', () => {
        it('has the zoom the map was made with', () => {
            expect(create().getZoom()).toBeCloseTo(4);
        });

        it('sets the zoom at once', () => {
            const map = create();

            map.setZoom(7);

            expect(map.getZoom()).toBeCloseTo(7);
        });
    });

    describe('getZoomRange()', () => {
        it('is the range of the view', () => {
            const { min, max } = create({
                minZoom: 2,
                maxZoom: 10,
            }).getZoomRange();

            expect(min).toBeCloseTo(2);
            expect(max).toBeCloseTo(10);
        });

        it('has a range when the map does not say one', () => {
            const { min, max } = create().getZoomRange();

            expect(min).toBeLessThan(max);
        });

        it('does not go lower than the extent lets the map zoom out', () => {
            // The map is kept inside its extent, so the zoom 0 of the range
            // of its view cannot be reached.
            const { min } = create({ minZoom: 0 }).getZoomRange();

            expect(min).toBeGreaterThan(0);
        });
    });

    describe('zoomBy()', () => {
        it('zooms in by the levels it is told to, with an animation', () => {
            const map = create();
            const animations = map.watchAnimations();

            map.zoomBy(1);

            expect(animations).toHaveLength(1);
            expect(animations[0].zoom).toBeCloseTo(5);
            expect(animations[0].duration).toBeGreaterThan(0);
            // It is on its way: the zoom has not changed yet.
            expect(map.getZoom()).toBeCloseTo(4);
        });

        it('zooms out with a negative number', () => {
            const map = create();
            const animations = map.watchAnimations();

            map.zoomBy(-1);

            expect(animations[0].zoom).toBeCloseTo(3);
        });

        it('stops at the most the map can zoom', () => {
            const map = create({ maxZoom: 5 });
            const animations = map.watchAnimations();

            map.zoomBy(3);

            expect(animations[0].zoom).toBeCloseTo(5);
        });
    });

    describe('viewchange', () => {
        it('is emitted when the zoom changes', () => {
            const map = create();
            const onViewChange = vi.fn();
            map.on('viewchange', onViewChange);

            map.setZoom(6);

            expect(onViewChange).toHaveBeenCalled();
        });

        it('is emitted when the size of the map changes: the zoom it can reach depends on it', () => {
            const map = new ResizableMap({
                center: [-106.3468, 56.1304],
                zoom: 4,
            });
            const onViewChange = vi.fn();
            map.on('viewchange', onViewChange);

            map.resize([640, 480]);

            expect(onViewChange).toHaveBeenCalled();
        });

        it('is not emitted for a subscription that was removed', () => {
            const map = create();
            const onViewChange = vi.fn();
            map.on('viewchange', onViewChange).remove();

            map.setZoom(6);

            expect(onViewChange).not.toHaveBeenCalled();
        });
    });
});
