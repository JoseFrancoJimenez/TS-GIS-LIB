// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LibMap } from '@/components/mapping/map.types';
import { ZoomControl } from '@/widgets/zoomControl/zoom-control';

/**
 * A map that only knows what the zoom control asks of it: its zoom and the
 * range of it, to set it or change it by levels, and to be listened to.
 * `change()` is the zoom changing by some other means than the control.
 */
const createMap = (zoom = 4, range = { min: 2, max: 18 }) => {
    const handlers = new Set<(payload: object) => void>();
    const state = { zoom };
    const setZoom = vi.fn((value: number) => {
        state.zoom = value;
    });
    const zoomBy = vi.fn();
    const map = {
        getZoom: vi.fn(() => state.zoom),
        getZoomRange: vi.fn(() => range),
        setZoom,
        zoomBy,
        on: vi.fn((_event: string, handler: (payload: object) => void) => {
            handlers.add(handler);
            return { remove: () => handlers.delete(handler) };
        }),
    } as unknown as LibMap;

    return {
        map,
        setZoom,
        zoomBy,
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
): ZoomControl => {
    const zoom = new ZoomControl();
    for (const [name, value] of Object.entries(attrs)) {
        zoom.setAttribute(name, value);
    }
    zoom.map = map;
    return document.body.appendChild(zoom);
};

/** The user moves the slider to a value. */
const slide = (zoom: ZoomControl, value: number): void => {
    const { slider } = zoom.elems;
    slider.value = String(value);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
};

/** The native button inside a button component: what a user clicks. */
const press = (zoom: ZoomControl, name: 'zoomIn' | 'zoomOut'): void => {
    zoom.elems[name].elems.control.click();
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('ZoomControl', () => {
    describe('what it is', () => {
        it('is a button to zoom in, a vertical range input and a button to zoom out', () => {
            const { zoomIn, slider, zoomOut } = create().elems;

            expect(zoomIn.icon).toBe('fa-solid fa-plus');
            expect(zoomOut.icon).toBe('fa-solid fa-minus');
            expect(slider.type).toBe('range');
            expect(slider.getAttribute('step')).toBe('any');
            expect(slider.getAttribute('aria-orientation')).toBe('vertical');
        });

        it('has the zoom in button first and the zoom out button last', () => {
            const zoom = create();
            const { zoomIn, slider, zoomOut } = zoom.elems;

            expect([...zoom.children]).toEqual([zoomIn, slider, zoomOut]);
        });

        it('is all off without a map', () => {
            const { zoomIn, slider, zoomOut } = create().elems;

            expect(zoomIn.disabled).toBe(true);
            expect(slider.disabled).toBe(true);
            expect(zoomOut.disabled).toBe(true);
        });
    });

    describe('slider', () => {
        it('is not shown unless the page asks for it', () => {
            const zoom = create();

            expect(zoom.slider).toBe(false);
            expect(zoom.elems.slider.hidden).toBe(true);
        });

        it('is shown when the attribute is there', () => {
            const zoom = create({ slider: '' });

            expect(zoom.slider).toBe(true);
            expect(zoom.elems.slider.hidden).toBe(false);
        });

        it('is shown and hidden as the property changes', () => {
            const zoom = create();

            zoom.slider = true;
            expect(zoom.elems.slider.hidden).toBe(false);

            zoom.slider = false;
            expect(zoom.elems.slider.hidden).toBe(true);
        });

        it('is shown when it was asked for before the control was in the page', () => {
            const zoom = new ZoomControl();
            zoom.slider = true;

            document.body.append(zoom);

            expect(zoom.elems.slider.hidden).toBe(false);
        });

        it('leaves the buttons as they are, shown or not', () => {
            const { map, zoomBy } = createMap();
            const zoom = create({}, map);

            press(zoom, 'zoomIn');
            zoom.slider = true;
            press(zoom, 'zoomOut');

            expect(zoomBy.mock.calls).toEqual([[1], [-1]]);
        });
    });

    describe('with a map', () => {
        it('is on, with the range and the zoom of the map', () => {
            const { map } = createMap(4, { min: 2, max: 18 });
            const { zoomIn, slider, zoomOut } = create({}, map).elems;

            expect(zoomIn.disabled).toBe(false);
            expect(zoomOut.disabled).toBe(false);
            expect(slider.disabled).toBe(false);
            expect(slider.min).toBe('2');
            expect(slider.max).toBe('18');
            expect(slider.value).toBe('4');
        });

        it('is as the map was given before it was in the page', () => {
            const { map } = createMap(6);
            const zoom = new ZoomControl();
            zoom.map = map;

            document.body.append(zoom);

            expect(zoom.elems.slider.value).toBe('6');
            expect(zoom.elems.slider.disabled).toBe(false);
        });

        it('zooms the map in by a level when the zoom in button is pressed', () => {
            const { map, zoomBy } = createMap();
            const zoom = create({}, map);

            press(zoom, 'zoomIn');

            expect(zoomBy).toHaveBeenCalledWith(1);
        });

        it('zooms the map out by a level when the zoom out button is pressed', () => {
            const { map, zoomBy } = createMap();
            const zoom = create({}, map);

            press(zoom, 'zoomOut');

            expect(zoomBy).toHaveBeenCalledWith(-1);
        });

        it('sets the zoom of the map when the user moves the slider', () => {
            const { map, setZoom } = createMap();
            const zoom = create({}, map);

            slide(zoom, 9.5);

            expect(setZoom).toHaveBeenCalledWith(9.5);
        });

        it('moves the slider when the zoom of the map changes by other means', () => {
            const { map, change } = createMap(4);
            const zoom = create({}, map);

            change(11);

            expect(zoom.elems.slider.value).toBe('11');
        });

        it('does not act on the map when the map moves the slider', () => {
            const { map, change, setZoom, zoomBy } = createMap(4);
            create({}, map);

            change(11);

            expect(setZoom).not.toHaveBeenCalled();
            expect(zoomBy).not.toHaveBeenCalled();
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
            const zoom = create({}, first.map);

            zoom.map = second.map;

            expect(first.handlers.size).toBe(0);
            expect(zoom.elems.slider.value).toBe('8');
        });

        it('is off when the map is taken away', () => {
            const { map, handlers } = createMap();
            const zoom = create({}, map);

            zoom.map = null;

            expect(handlers.size).toBe(0);
            expect(zoom.elems.slider.disabled).toBe(true);
            expect(zoom.elems.zoomIn.disabled).toBe(true);
        });

        it('does not act on a map it no longer has', () => {
            const { map, setZoom, zoomBy } = createMap();
            const zoom = create({}, map);

            zoom.map = null;
            slide(zoom, 7);
            zoom.elems.zoomIn.dispatchEvent(new Event('click'));

            expect(setZoom).not.toHaveBeenCalled();
            expect(zoomBy).not.toHaveBeenCalled();
        });

        it('stops following the map when it leaves the page, and starts again when it comes back', () => {
            const { map, handlers, change } = createMap(4);
            const zoom = create({}, map);

            zoom.remove();
            expect(handlers.size).toBe(0);

            document.body.append(zoom);
            expect(handlers.size).toBe(1);
            change(12);
            expect(zoom.elems.slider.value).toBe('12');
        });
    });

    describe('labels', () => {
        it('are the names of the slider and of the two buttons, with defaults', () => {
            const zoom = create();

            expect(zoom.label).toBe('Map zoom control');
            expect(zoom.zoomInLabel).toBe('Zoom in');
            expect(zoom.zoomOutLabel).toBe('Zoom out');
            expect(zoom.elems.slider.getAttribute('aria-label')).toBe(
                'Map zoom control'
            );
            expect(zoom.elems.zoomIn.title).toBe('Zoom in');
            expect(zoom.elems.zoomOut.title).toBe('Zoom out');
        });

        it('are the ones the page sets, and follow their changes', () => {
            const zoom = create({
                label: 'Zoom',
                'zoom-in-label': 'Más',
                'zoom-out-label': 'Menos',
            });
            expect(zoom.elems.slider.getAttribute('aria-label')).toBe('Zoom');
            expect(zoom.elems.zoomIn.title).toBe('Más');
            expect(zoom.elems.zoomOut.title).toBe('Menos');

            zoom.label = 'Commande de zoom de la carte';
            zoom.zoomInLabel = 'Agrandir';
            zoom.zoomOutLabel = 'Réduire';

            expect(zoom.elems.slider.getAttribute('aria-label')).toBe(
                'Commande de zoom de la carte'
            );
            expect(zoom.elems.zoomIn.title).toBe('Agrandir');
            expect(zoom.elems.zoomOut.title).toBe('Réduire');
        });

        it('are the default ones again when the attribute is empty', () => {
            const zoom = create({ label: '', 'zoom-in-label': '' });

            expect(zoom.label).toBe('Map zoom control');
            expect(zoom.zoomInLabel).toBe('Zoom in');
        });
    });
});
