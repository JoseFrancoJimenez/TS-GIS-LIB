// @vitest-environment jsdom
import View from 'ol/View.js';
import { fromLonLat } from 'ol/proj.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import type { MapConfig } from '@/components/mapping';
import { MapDefaults, OlLibMap } from '@/components/mapping';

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

/** What an animation of the view is sent to, and how long it takes. */
type ViewAnimation = { zoom: number; duration: number; center?: number[] };

/** A map that lets a test watch its view. */
class AnimatedMap extends OlLibMap {
    /** The view of the map. */
    view(): View {
        return this.olMap.getView();
    }

    /** Where each animation of the view is sent to, and how long it takes. */
    watchAnimations(): ViewAnimation[] {
        const animations: ViewAnimation[] = [];
        const view = this.olMap.getView();
        const animate = view.animate.bind(view);
        view.animate = ((options: ViewAnimation) => {
            animations.push({
                zoom: options.zoom,
                duration: options.duration,
                center: options.center,
            });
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

    describe('viewChanged', () => {
        it('is emitted when the zoom changes', () => {
            const map = create();
            const onViewChange = vi.fn();
            map.on('viewChanged', onViewChange);

            map.setZoom(6);

            expect(onViewChange).toHaveBeenCalled();
        });

        it('is emitted when the size of the map changes: the zoom it can reach depends on it', () => {
            const map = new ResizableMap({
                center: [-106.3468, 56.1304],
                zoom: 4,
            });
            const onViewChange = vi.fn();
            map.on('viewChanged', onViewChange);

            map.resize([640, 480]);

            expect(onViewChange).toHaveBeenCalled();
        });

        it('is not emitted for a subscription that was removed', () => {
            const map = create();
            const onViewChange = vi.fn();
            map.on('viewChanged', onViewChange).remove();

            map.setZoom(6);

            expect(onViewChange).not.toHaveBeenCalled();
        });
    });

    describe('the view it starts with', () => {
        it('is at the center and the zoom of the config, the center given as longitude and latitude', () => {
            const map = create({ center: [-75.7, 45.4], zoom: 6 });

            const [x, y] = fromLonLat([-75.7, 45.4]);
            const [centerX, centerY] = map.view().getCenter()!;
            expect(centerX).toBeCloseTo(x, 3);
            expect(centerY).toBeCloseTo(y, 3);
            expect(map.getZoom()).toBeCloseTo(6);
        });

        it('is at the home of the defaults when the config says no center and no zoom', () => {
            const map = new AnimatedMap({});

            const [x, y] = fromLonLat(MapDefaults.HOME_CENTER);
            const [centerX, centerY] = map.view().getCenter()!;
            expect(centerX).toBeCloseTo(x, 3);
            expect(centerY).toBeCloseTo(y, 3);
            expect(map.getZoom()).toBeCloseTo(MapDefaults.HOME_ZOOM);
        });

        it('is in Web Mercator unless the config says another projection', () => {
            expect(create().getProjection().getCode()).toBe('EPSG:3857');
            expect(
                create({ projection: 'EPSG:4326' }).getProjection().getCode()
            ).toBe('EPSG:4326');
        });
    });

    describe('zoomTo()', () => {
        it('animates to the place at the zoom it is told, for a second', () => {
            const map = create();
            const animations = map.watchAnimations();

            map.zoomTo(-75.7, 45.4, 10);

            expect(animations).toEqual([
                { zoom: 10, duration: 1000, center: fromLonLat([-75.7, 45.4]) },
            ]);
        });

        it('zooms to 14 if it is not told', () => {
            const map = create();
            const animations = map.watchAnimations();

            map.zoomTo(-75.7, 45.4);

            expect(animations[0].zoom).toBe(14);
        });

        it('cuts short an animation that was going on', () => {
            const map = create();
            const cancel = vi.spyOn(map.view(), 'cancelAnimations');

            map.zoomTo(-75.7, 45.4);

            expect(cancel).toHaveBeenCalledTimes(1);
        });

        it('takes the longitude and the latitude in the projection of the map', () => {
            const map = create({ projection: 'EPSG:4326' });
            const animations = map.watchAnimations();

            map.zoomTo(-75.7, 45.4, 10);

            expect(animations[0].center).toEqual([-75.7, 45.4]);
        });
    });

    describe('zoomToHome()', () => {
        it('goes back to where the map started, at the zoom it started with', () => {
            const map = create({ center: [-75.7, 45.4], zoom: 6 });
            const animations = map.watchAnimations();
            map.setZoom(9);

            map.zoomToHome();

            expect(animations).toEqual([
                { zoom: 6, duration: 1000, center: fromLonLat([-75.7, 45.4]) },
            ]);
        });
    });

    describe('zoomToHome() of a map that was made with no config', () => {
        it('goes to the home of the defaults', () => {
            const map = new AnimatedMap({});
            const animations = map.watchAnimations();

            map.zoomToHome();

            expect(animations).toEqual([
                {
                    zoom: MapDefaults.HOME_ZOOM,
                    duration: 1000,
                    center: fromLonLat(MapDefaults.HOME_CENTER),
                },
            ]);
        });
    });

    describe('zoomToHome() in another projection', () => {
        it('goes back to the center it started at', () => {
            const map = create({
                projection: 'EPSG:4326',
                center: [-75.7, 45.4],
                zoom: 6,
            });
            const animations = map.watchAnimations();

            map.zoomToHome();

            expect(animations[0].center).toEqual([-75.7, 45.4]);
        });
    });

    describe('zoomToExtent()', () => {
        it('fits the view to the extent, up to the zoom 14, with a margin, in a second', () => {
            const map = create();
            const view = map.view();
            const cancel = vi.spyOn(view, 'cancelAnimations');
            const fit = vi.spyOn(view, 'fit').mockImplementation(() => {});

            map.zoomToExtent([0, 0, 1000, 1000]);

            expect(cancel).toHaveBeenCalledTimes(1);
            expect(fit).toHaveBeenCalledWith([0, 0, 1000, 1000], {
                maxZoom: 14,
                duration: 1000,
                padding: [24, 24, 24, 24],
            });
        });

        it('takes the zoom, the time and the margin it is told', () => {
            const map = create();
            const fit = vi
                .spyOn(map.view(), 'fit')
                .mockImplementation(() => {});

            map.zoomToExtent([0, 0, 1000, 1000], {
                maxZoom: 8,
                duration: 0,
                padding: [1, 2, 3, 4],
            });

            expect(fit).toHaveBeenCalledWith([0, 0, 1000, 1000], {
                maxZoom: 8,
                duration: 0,
                padding: [1, 2, 3, 4],
            });
        });
    });
});
