// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LibMap } from '@/components/mapping/map.types';
import { ZoomSlider } from '@/widgets/zoomSlider/zoom-slider';

/**
 * A map that only knows what the slider asks of it: its zoom and the range of
 * it, to set the zoom, and to be listened to. `change()` is the zoom changing
 * by some other means than the slider.
 */
const createMap = (zoom = 4, range = { min: 2, max: 18 }) => {
    const handlers = new Set<(payload: object) => void>();
    const state = { zoom };
    const setZoom = vi.fn((value: number) => {
        state.zoom = value;
    });
    const map = {
        getZoom: vi.fn(() => state.zoom),
        getZoomRange: vi.fn(() => range),
        setZoom,
        on: vi.fn((_event: string, handler: (payload: object) => void) => {
            handlers.add(handler);
            return { remove: () => handlers.delete(handler) };
        }),
    } as unknown as LibMap;

    return {
        map,
        setZoom,
        handlers,
        change: (value: number): void => {
            state.zoom = value;
            handlers.forEach((handler) => handler({}));
        },
    };
};

const create = (
    attrs: Record<string, string> = {},
    map: LibMap | null = null
): ZoomSlider => {
    const slider = new ZoomSlider();
    for (const [name, value] of Object.entries(attrs)) {
        slider.setAttribute(name, value);
    }
    slider.map = map;
    return document.body.appendChild(slider);
};

/** The user moves the slider to a value. */
const slide = (slider: ZoomSlider, value: number): void => {
    const { input } = slider.elems;
    input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('ZoomSlider', () => {
    describe('what it is', () => {
        it('is a native range input, vertical, for any value', () => {
            const { input } = create().elems;

            expect(input.type).toBe('range');
            expect(input.getAttribute('step')).toBe('any');
            expect(input.getAttribute('aria-orientation')).toBe('vertical');
        });

        it('is off without a map', () => {
            expect(create().elems.input.disabled).toBe(true);
        });
    });

    describe('with a map', () => {
        it('is on, with the range and the zoom of the map', () => {
            const { map } = createMap(4, { min: 2, max: 18 });
            const { input } = create({}, map).elems;

            expect(input.disabled).toBe(false);
            expect(input.min).toBe('2');
            expect(input.max).toBe('18');
            expect(input.value).toBe('4');
        });

        it('is as the map was given before it was in the page', () => {
            const { map } = createMap(6);
            const slider = new ZoomSlider();
            slider.map = map;

            document.body.append(slider);

            expect(slider.elems.input.value).toBe('6');
            expect(slider.elems.input.disabled).toBe(false);
        });

        it('sets the zoom of the map when the user moves it', () => {
            const { map, setZoom } = createMap();
            const slider = create({}, map);

            slide(slider, 9.5);

            expect(setZoom).toHaveBeenCalledWith(9.5);
        });

        it('moves when the zoom of the map changes by other means', () => {
            const { map, change } = createMap(4);
            const slider = create({}, map);

            change(11);

            expect(slider.elems.input.value).toBe('11');
        });

        it('does not set the zoom of the map when the map moves it', () => {
            const { map, change, setZoom } = createMap(4);
            create({}, map);

            change(11);

            expect(setZoom).not.toHaveBeenCalled();
        });

        it('listens to the `viewchange` event of the map', () => {
            const { map } = createMap();
            create({}, map);

            expect(map.on).toHaveBeenCalledWith(
                'viewchange',
                expect.any(Function)
            );
        });
    });

    describe('following the map', () => {
        it('follows the new map when it is given another one', () => {
            const first = createMap(4);
            const second = createMap(8);
            const slider = create({}, first.map);

            slider.map = second.map;

            expect(first.handlers.size).toBe(0);
            expect(slider.elems.input.value).toBe('8');
        });

        it('is off when the map is taken away', () => {
            const { map, handlers } = createMap();
            const slider = create({}, map);

            slider.map = null;

            expect(handlers.size).toBe(0);
            expect(slider.elems.input.disabled).toBe(true);
        });

        it('does not act on a map it no longer has', () => {
            const { map, setZoom } = createMap();
            const slider = create({}, map);

            slider.map = null;
            slide(slider, 7);

            expect(setZoom).not.toHaveBeenCalled();
        });

        it('stops following the map when it leaves the page, and starts again when it comes back', () => {
            const { map, handlers, change } = createMap(4);
            const slider = create({}, map);

            slider.remove();
            expect(handlers.size).toBe(0);

            document.body.append(slider);
            expect(handlers.size).toBe(1);
            change(12);
            expect(slider.elems.input.value).toBe('12');
        });
    });

    describe('label', () => {
        it('is the name of the slider for assistive technology', () => {
            const slider = create();

            expect(slider.label).toBe('Map zoom control');
            expect(slider.elems.input.getAttribute('aria-label')).toBe(
                'Map zoom control'
            );
        });

        it('is the one the page sets, and follows its changes', () => {
            const slider = create({ label: 'Zoom' });
            expect(slider.elems.input.getAttribute('aria-label')).toBe('Zoom');

            slider.label = 'Commande de zoom de la carte';

            expect(slider.elems.input.getAttribute('aria-label')).toBe(
                'Commande de zoom de la carte'
            );
        });

        it('is the default one again when the attribute is empty', () => {
            const slider = create({ label: '' });

            expect(slider.label).toBe('Map zoom control');
        });
    });
});
