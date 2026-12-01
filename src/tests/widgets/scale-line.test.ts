// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LibMap } from '@/components/mapping/map.types';
import { ScaleLine } from '@/widgets/scaleLine/scale-line';

/**
 * A map that only knows what the scale line asks of it: how many metres a pixel
 * covers, and to be listened to. `change()` is the map moving or zooming.
 */
const createMap = (groundResolution = 10) => {
    const handlers = new Set<(payload: object) => void>();
    const state = { groundResolution };
    const map = {
        getGroundResolution: vi.fn(() => state.groundResolution),
        on: vi.fn((_event: string, handler: (payload: object) => void) => {
            handlers.add(handler);
            return { remove: () => handlers.delete(handler) };
        }),
    } as unknown as LibMap;

    return {
        map,
        handlers,
        change: (resolution: number): void => {
            state.groundResolution = resolution;
            handlers.forEach((handler) => handler({}));
        },
    };
};

const create = (
    attrs: Record<string, string> = {},
    map: LibMap | null = null
): ScaleLine => {
    const scaleLine = new ScaleLine();
    for (const [name, value] of Object.entries(attrs)) {
        scaleLine.setAttribute(name, value);
    }
    scaleLine.map = map;
    return document.body.appendChild(scaleLine);
};

const textOf = (scaleLine: ScaleLine): string =>
    scaleLine.elems.label.textContent ?? '';

afterEach(() => {
    document.body.replaceChildren();
});

describe('ScaleLine', () => {
    describe('what it shows', () => {
        it('shows nothing without a map', () => {
            const scaleLine = create();

            expect(scaleLine.elems.bar.hidden).toBe(true);
        });

        it('shows a bar and the distance it stands for', () => {
            const { map } = createMap(10);
            const scaleLine = create({}, map);

            expect(scaleLine.elems.bar.hidden).toBe(false);
            expect(scaleLine.elems.bar.style.width).toBe('100px');
            expect(textOf(scaleLine)).toBe('1000 m');
        });

        it('shows nothing where the map has no scale', () => {
            const { map } = createMap(NaN);
            const scaleLine = create({}, map);

            expect(scaleLine.elems.bar.hidden).toBe(true);
        });

        it('shows the scale of a map it was given before it was in the page', () => {
            const { map } = createMap(10);
            const scaleLine = new ScaleLine();
            scaleLine.map = map;

            document.body.append(scaleLine);

            expect(textOf(scaleLine)).toBe('1000 m');
        });
    });

    describe('following the map', () => {
        it('changes the bar when the map does', () => {
            const { map, change } = createMap(10);
            const scaleLine = create({}, map);

            change(100);

            expect(textOf(scaleLine)).toBe('10 km');
        });

        it('listens to the `viewchange` event of the map', () => {
            const { map } = createMap();
            create({}, map);

            expect(map.on).toHaveBeenCalledWith(
                'viewchange',
                expect.any(Function)
            );
        });

        it('follows the new map when it is given another one', () => {
            const first = createMap(10);
            const second = createMap(100);
            const scaleLine = create({}, first.map);

            scaleLine.map = second.map;

            expect(first.handlers.size).toBe(0);
            expect(textOf(scaleLine)).toBe('10 km');
        });

        it('shows nothing when the map is taken away', () => {
            const { map, handlers } = createMap();
            const scaleLine = create({}, map);

            scaleLine.map = null;

            expect(handlers.size).toBe(0);
            expect(scaleLine.elems.bar.hidden).toBe(true);
        });

        it('stops following the map when it leaves the page, and starts again when it comes back', () => {
            const { map, handlers, change } = createMap(10);
            const scaleLine = create({}, map);

            scaleLine.remove();
            expect(handlers.size).toBe(0);

            document.body.append(scaleLine);
            expect(handlers.size).toBe(1);
            change(100);
            expect(textOf(scaleLine)).toBe('10 km');
        });
    });

    describe('units, min-width and max-width', () => {
        it('are metric, 64 and none unless the page says another', () => {
            const scaleLine = create();

            expect(scaleLine.units).toBe('metric');
            expect(scaleLine.minWidth).toBe(64);
            expect(scaleLine.maxWidth).toBeUndefined();
        });

        it('are the ones of the attributes', () => {
            const scaleLine = create({
                units: 'nautical',
                'min-width': '100',
                'max-width': '200',
            });

            expect(scaleLine.units).toBe('nautical');
            expect(scaleLine.minWidth).toBe(100);
            expect(scaleLine.maxWidth).toBe(200);
        });

        it('are the default ones when the attribute is not valid', () => {
            const scaleLine = create({
                units: 'cubits',
                'min-width': 'wide',
                'max-width': '-3',
            });

            expect(scaleLine.units).toBe('metric');
            expect(scaleLine.minWidth).toBe(64);
            expect(scaleLine.maxWidth).toBeUndefined();
        });

        it('change the bar when they change', () => {
            const { map } = createMap(1);
            const scaleLine = create({}, map);
            expect(textOf(scaleLine)).toBe('100 m');

            scaleLine.units = 'imperial';
            expect(textOf(scaleLine)).toBe('500 ft');

            scaleLine.units = 'metric';
            scaleLine.minWidth = 20;
            expect(textOf(scaleLine)).toBe('20 m');

            // 20 m is as wide as the most width: the one before it is used.
            scaleLine.maxWidth = 20;
            expect(textOf(scaleLine)).toBe('10 m');
        });

        it('take the limit off when max-width is set to undefined', () => {
            const scaleLine = create({ 'max-width': '50' });

            scaleLine.maxWidth = undefined;

            expect(scaleLine.hasAttribute('max-width')).toBe(false);
        });
    });
});
