// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { MapConfig } from '@/components/mapping/map.types';
import { OlLibMap } from '@/components/mapping/openLayers/olLibMap';

const create = (config: MapConfig = {}): OlLibMap =>
    new OlLibMap({ center: [-106.3468, 56.1304], zoom: 4, ...config });

/** A map whose size can be changed, as a window does. */
class ResizableMap extends OlLibMap {
    resize(size: [number, number]): void {
        this.olMap.setSize(size);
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

    describe('getGroundResolution()', () => {
        it('is the metres that a pixel covers, which is a positive number', () => {
            expect(create().getGroundResolution()).toBeGreaterThan(0);
        });

        it('is half as many at the next zoom', () => {
            const map = create();
            const before = map.getGroundResolution();

            map.setZoom(map.getZoom() + 1);

            expect(map.getGroundResolution() / before).toBeCloseTo(0.5, 3);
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
