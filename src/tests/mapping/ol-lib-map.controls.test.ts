// @vitest-environment jsdom
import Attribution from 'ol/control/Attribution.js';
import Zoom from 'ol/control/Zoom.js';
import ScaleLine from 'ol/control/ScaleLine.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import type { MapConfig } from '@/components/mapping';
import { OlLibMap } from '@/components/mapping';

beforeEach(stubResizeObserver);

afterEach(() => {
    vi.unstubAllGlobals();
});

/** A map that says which controls it has. */
class ProbeMap extends OlLibMap {
    controls(): unknown[] {
        return this.olMap.getControls().getArray();
    }
}

const create = (config: MapConfig = {}): ProbeMap =>
    new ProbeMap({ center: [-106.3468, 56.1304], zoom: 4, ...config });

const scaleLinesOf = (map: ProbeMap): ScaleLine[] =>
    map.controls().filter((control) => control instanceof ScaleLine);

const zoomsOf = (map: ProbeMap): Zoom[] =>
    map.controls().filter((control) => control instanceof Zoom);

describe('OlLibMap controls', () => {
    describe('addScaleLine()', () => {
        it('puts a scale line on the map, in metric units', () => {
            const map = create();

            map.addScaleLine();

            const [scaleLine] = scaleLinesOf(map);
            expect(scaleLine).toBeDefined();
            expect(scaleLine.getUnits()).toBe('metric');
        });

        it('measures in the units it is told to', () => {
            const map = create();

            map.addScaleLine({
                units: 'nautical',
                minWidth: 80,
                maxWidth: 160,
            });

            expect(scaleLinesOf(map)[0].getUnits()).toBe('nautical');
        });

        it('takes the scale line off the map when the subscription is removed', () => {
            const map = create();
            const subscription = map.addScaleLine();

            subscription.remove();

            expect(scaleLinesOf(map)).toHaveLength(0);
        });
    });

    describe('zoomControl', () => {
        it('has the zoom buttons of the engine unless the config says it does not', () => {
            expect(zoomsOf(create())).toHaveLength(1);
            expect(zoomsOf(create({ zoomControl: true }))).toHaveLength(1);
        });

        it('has none when the config turns them off', () => {
            expect(zoomsOf(create({ zoomControl: false }))).toHaveLength(0);
        });

        it('still has the other controls of the engine when they are off', () => {
            const map = create({ zoomControl: false });

            expect(map.controls().length).toBeGreaterThan(0);
        });
    });

    describe('showAttribution()', () => {
        const attributionsOf = (map: ProbeMap): Attribution[] =>
            map.controls().filter((control) => control instanceof Attribution);

        it('is on at first', () => {
            expect(attributionsOf(create())).toHaveLength(1);
        });

        it('takes the attribution off the map, and puts it back', () => {
            const map = create();

            map.showAttribution(false);
            expect(attributionsOf(map)).toHaveLength(0);

            map.showAttribution(true);
            expect(attributionsOf(map)).toHaveLength(1);
        });

        it('does nothing if it is already as it is told', () => {
            const map = create();

            map.showAttribution(true);
            expect(attributionsOf(map)).toHaveLength(1);

            map.showAttribution(false);
            map.showAttribution(false);
            expect(attributionsOf(map)).toHaveLength(0);
        });
    });
});
