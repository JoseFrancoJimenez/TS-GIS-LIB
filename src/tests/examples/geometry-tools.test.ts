// @vitest-environment jsdom
import Feature from 'ol/Feature.js';
import type OLMap from 'ol/Map.js';
import BaseEvent from 'ol/events/Event.js';
import Point from 'ol/geom/Point.js';
import Polygon from 'ol/geom/Polygon.js';
import Draw, { DrawEvent } from 'ol/interaction/Draw.js';
import type Layer from 'ol/layer/Layer.js';
import type VectorLayer from 'ol/layer/Vector.js';
import { fromLonLat } from 'ol/proj.js';
import type VectorSource from 'ol/source/Vector.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from '../mapping/stub-resize-observer';
import { GeometryTools } from '../../examples/app/ui/geometry-tools';
import { OlLibMap } from '@/components/mapping';
import type { DrawTools } from '@/components/mapping';
import type { Button, ToggleButton } from '@/ui/buttons';

beforeEach(stubResizeObserver);

afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

/** A map that is not drawn (jsdom has no canvas), and lets a test reach what is drawn on it. */
class ProbeMap extends OlLibMap {
    protected override setTarget(): void {}

    /** The layers of the map, from the bottom: the layer of the figures is the last. */
    stack(): Array<VectorLayer<VectorSource>> {
        return this.olMap.getLayers().getArray() as Array<
            VectorLayer<VectorSource>
        >;
    }

    /** The layer the figures are on. */
    figures(): VectorLayer<VectorSource> {
        return this.stack().at(-1)!;
    }

    /** The draw interaction that is on the map, if any. */
    interaction(): Draw | undefined {
        return this.olMap
            .getInteractions()
            .getArray()
            .find((each): each is Draw => each instanceof Draw);
    }

    /** The user clicks the map, on top of `feature`. */
    clickOn(feature: Feature): void {
        const layer = this.figures();
        const openLayers: OLMap = this.olMap;
        vi.spyOn(openLayers, 'forEachFeatureAtPixel').mockImplementation(((
            _pixel: unknown,
            callback: (feature: Feature, layer: Layer) => boolean,
            options?: { layerFilter?: (layer: Layer) => boolean }
        ) => {
            if (options?.layerFilter?.(layer)) return callback(feature, layer);
        }) as never);
        openLayers.dispatchEvent(
            Object.assign(new BaseEvent('singleclick'), { pixel: [1, 1] })
        );
    }
}

const create = () => {
    const map = new ProbeMap({ center: [-96.8, 71.4], zoom: 3 });
    const createDrawTools = vi.spyOn(map, 'createDrawTools');
    const widget = document.body.appendChild(new GeometryTools());
    widget.configure({ map });
    const tools = createDrawTools.mock.results[0].value as DrawTools;

    const named = <T extends HTMLElement>(name: string): T =>
        widget.elems[name] as T;
    return {
        map,
        widget,
        tools,
        source: map.figures().getSource()!,
        point: named<ToggleButton>('point'),
        polygon: named<ToggleButton>('polygon'),
        select: named<ToggleButton>('select'),
        undo: named<Button>('undo'),
        cancel: named<Button>('cancel'),
        remove: named<Button>('remove'),
        distance: named<HTMLInputElement>('distance'),
        buffer: named<Button>('buffer'),
        merge: named<Button>('merge'),
        clear: named<Button>('clear'),
        summary: named('summary'),
        message: named('message'),
    };
};

/** The user presses a button: a toggle flips itself and says so. */
const press = (button: HTMLElement): void => {
    button.click();
};

/** A square with its lower left corner at `x`, `y`, in meters. */
const square = (x: number, y: number, size = 1000): Feature<Polygon> =>
    new Feature(
        new Polygon([
            [
                [x, y],
                [x + size, y],
                [x + size, y + size],
                [x, y + size],
                [x, y],
            ],
        ])
    );

const pointAt = (longitude: number, latitude: number): Feature<Point> =>
    new Feature(new Point(fromLonLat([longitude, latitude])));

/** Lets the promises that are pending go on. */
const settle = (): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve));

describe('GeometryTools', () => {
    describe('without a map', () => {
        it('has nothing to use, and says that nothing is drawn', () => {
            const widget = document.body.appendChild(new GeometryTools());
            const { point, polygon, select, buffer, merge, clear } =
                widget.elems;

            for (const button of [
                point,
                polygon,
                select,
                buffer,
                merge,
                clear,
            ]) {
                expect((button as Button).disabled).toBe(true);
            }
            expect(widget.elems.summary.textContent).toBe(
                'Nothing is drawn yet.'
            );
            expect(widget.active).toBe(false);
        });
    });

    describe('with a map', () => {
        it('has the modes on, and what needs something drawn off', () => {
            const widget = create();
            const { point, polygon, select } = widget;
            const { undo, cancel, remove, buffer, merge, clear } = widget;

            expect([point, polygon, select].map((b) => b.disabled)).toEqual([
                false,
                false,
                false,
            ]);
            expect(
                [undo, cancel, remove, buffer, merge, clear].map(
                    (b) => b.disabled
                )
            ).toEqual([true, true, true, true, true, true]);
        });

        it('draws on a layer of its own, over the layers of the map', () => {
            const { map } = create();

            expect(map.figures().getZIndex()).toBe(1000);
        });
    });

    describe('the modes', () => {
        it('Point turns drawing on, and the button is pressed', () => {
            const { tools, widget, point, map } = create();

            press(point);

            expect(tools.isActive).toBe(true);
            expect(point.pressed).toBe(true);
            expect(widget.active).toBe(true);
            expect(map.interaction()).toBeInstanceOf(Draw);
        });

        it('Polygon takes the place of Point: only one is on', () => {
            const { point, polygon } = create();
            press(point);

            press(polygon);

            expect(point.pressed).toBe(false);
            expect(polygon.pressed).toBe(true);
        });

        it('pressing the mode that is on turns it off', () => {
            const { tools, widget, point } = create();
            press(point);

            press(point);

            expect(point.pressed).toBe(false);
            expect(tools.isActive).toBe(false);
            expect(widget.active).toBe(false);
        });

        it('Select takes the place of drawing', () => {
            const { tools, point, select } = create();
            press(point);

            press(select);

            expect(select.pressed).toBe(true);
            expect(point.pressed).toBe(false);
            expect(tools.isSelecting).toBe(true);
            expect(tools.isActive).toBe(false);
        });

        it('drawing takes the place of Select', () => {
            const { tools, select, polygon } = create();
            press(select);

            press(polygon);

            expect(select.pressed).toBe(false);
            expect(polygon.pressed).toBe(true);
            expect(tools.isSelecting).toBe(false);
        });

        it('stop() turns the mode that is on off', () => {
            const { widget, tools, point, select } = create();
            press(point);

            widget.stop();

            expect(widget.active).toBe(false);
            expect(point.pressed).toBe(false);
            expect(tools.isActive).toBe(false);

            press(select);
            widget.stop();
            expect(select.pressed).toBe(false);
            expect(tools.isSelecting).toBe(false);
        });
    });

    describe('what there is', () => {
        it('says how many points and polygons there are', () => {
            const { source, summary } = create();

            source.addFeatures([
                pointAt(-75.7, 45.4),
                pointAt(-79.4, 43.7),
                square(0, 0),
            ]);

            expect(summary.textContent).toBe('2 points, 1 polygon');
        });

        it('says it in the singular', () => {
            const { source, summary } = create();

            source.addFeatures([pointAt(-75.7, 45.4), square(0, 0)]);

            expect(summary.textContent).toBe('1 point, 1 polygon');
        });

        it('says how many are selected', () => {
            const { source, summary, map, select } = create();
            const chosen = pointAt(-75.7, 45.4);
            source.addFeatures([chosen, square(0, 0)]);
            press(select);

            map.clickOn(chosen);

            expect(summary.textContent).toBe('1 point, 1 polygon, 1 selected');
        });
    });

    describe('a polygon that is being drawn', () => {
        it('can be undone or cancelled while there is a sketch, and not before or after', () => {
            const { map, polygon, undo, cancel } = create();
            press(polygon);
            expect([undo.disabled, cancel.disabled]).toEqual([true, true]);

            const sketch = new Feature(new Point([0, 0]));
            map.interaction()!.dispatchEvent(
                new DrawEvent('drawstart', sketch)
            );
            expect([undo.disabled, cancel.disabled]).toEqual([false, false]);

            map.interaction()!.dispatchEvent(
                new DrawEvent('drawabort', sketch)
            );
            expect([undo.disabled, cancel.disabled]).toEqual([true, true]);
        });

        it('Undo takes the last corner off, and Cancel drops the sketch', () => {
            const { tools, map, polygon, undo, cancel } = create();
            press(polygon);
            map.interaction()!.dispatchEvent(
                new DrawEvent('drawstart', new Feature(new Point([0, 0])))
            );
            const removeLast = vi
                .spyOn(map.interaction()!, 'removeLastPoint')
                .mockImplementation(() => {});
            const drop = vi.spyOn(tools, 'cancel');

            undo.click();
            cancel.click();

            expect(removeLast).toHaveBeenCalledTimes(1);
            expect(drop).toHaveBeenCalledTimes(1);
        });
    });

    describe('deleting', () => {
        it('Delete selected is on while something is selected, and deletes it', () => {
            const { source, map, select, remove, tools } = create();
            const keep = square(0, 0);
            const gone = square(5000, 5000);
            source.addFeatures([keep, gone]);
            press(select);
            expect(remove.disabled).toBe(true);

            map.clickOn(gone);
            expect(remove.disabled).toBe(false);
            remove.click();

            expect(tools.features).toEqual([keep]);
            expect(remove.disabled).toBe(true);
        });
    });

    describe('the buffer', () => {
        it('needs a point and a distance of more than zero', () => {
            const { source, distance, buffer } = create();
            expect(buffer.disabled).toBe(true);

            source.addFeature(square(0, 0));
            expect(buffer.disabled).toBe(true);

            source.addFeature(pointAt(-75.7, 45.4));
            expect(buffer.disabled).toBe(false);

            for (const value of ['0', '-3', '']) {
                distance.value = value;
                distance.dispatchEvent(new Event('input'));
                expect(buffer.disabled).toBe(true);
            }
            distance.value = '2';
            distance.dispatchEvent(new Event('input'));
            expect(buffer.disabled).toBe(false);
        });

        it('draws a polygon around each point, as far as the distance says, in the unit that is picked', async () => {
            const { tools, widget, source, distance, buffer, message } =
                create();
            source.addFeatures([pointAt(-75.7, 45.4), pointAt(-79.4, 43.7)]);
            const draw = vi.spyOn(tools, 'buffer');
            distance.value = '30';
            distance.dispatchEvent(new Event('input'));
            const { unit } = widget.elems;
            unit.value = unit.items.find(({ id }) => id === 'miles');

            buffer.click();

            expect(draw).toHaveBeenCalledWith(30, 'miles');
            // The library of the buffers is loaded the first time: wait for it.
            await vi.waitFor(() =>
                expect(message.textContent).toBe('2 buffers were added.')
            );
            expect(tools.features).toHaveLength(4);
        });

        it('is in kilometers and one unit of distance at the start', async () => {
            const { tools, source, buffer, distance } = create();
            source.addFeature(pointAt(-75.7, 45.4));
            const draw = vi.spyOn(tools, 'buffer').mockResolvedValue([]);

            buffer.click();
            await settle();

            expect(distance.value).toBe('1');
            expect(draw).toHaveBeenCalledWith(1, 'kilometers');
        });

        it('is off while the buffers are being drawn, and on again after', async () => {
            const { tools, source, buffer } = create();
            source.addFeature(pointAt(-75.7, 45.4));
            let finish: (value: Feature[]) => void = () => {};
            vi.spyOn(tools, 'buffer').mockReturnValue(
                new Promise<Feature[]>((resolve) => (finish = resolve))
            );

            buffer.click();
            expect(buffer.disabled).toBe(true);

            finish([]);
            await settle();
            expect(buffer.disabled).toBe(false);
        });

        it('says why when the buffers could not be drawn, and can be tried again', async () => {
            const { tools, source, buffer, message } = create();
            source.addFeature(pointAt(-75.7, 45.4));
            vi.spyOn(tools, 'buffer').mockRejectedValue(new Error('boom'));

            buffer.click();
            await settle();

            expect(message.textContent).toBe(
                'The buffers could not be drawn: boom'
            );
            expect(buffer.disabled).toBe(false);
        });
    });

    describe('the figures', () => {
        it('Merge joins the polygons that overlap, and says how many figures are left', () => {
            const { tools, source, merge, message } = create();
            source.addFeatures([
                square(0, 0),
                square(500, 500),
                square(100000, 100000),
            ]);

            merge.click();

            expect(tools.features).toHaveLength(2);
            expect(message.textContent).toBe(
                'The figures were merged into 2 figures.'
            );
        });

        it('Clear removes everything, and what was said', () => {
            const { tools, source, clear, merge, message, summary } = create();
            source.addFeatures([square(0, 0), square(500, 500)]);
            merge.click();

            clear.click();

            expect(tools.features).toEqual([]);
            expect(message.textContent).toBe('');
            expect(summary.textContent).toBe('Nothing is drawn yet.');
            expect(clear.disabled).toBe(true);
            expect(merge.disabled).toBe(true);
        });
    });

    describe('the map it is given', () => {
        it('lets go of the draw tools of the map it had: their layer is gone', () => {
            const { widget, map } = create();
            const layer = map.figures();

            widget.configure({ map: null });

            expect(map.stack()).not.toContain(layer);
        });

        it('is off again without a map', () => {
            const { widget, point, buffer, summary } = create();

            widget.configure({ map: null });

            expect(point.disabled).toBe(true);
            expect(buffer.disabled).toBe(true);
            expect(summary.textContent).toBe('Nothing is drawn yet.');
            expect(widget.active).toBe(false);
        });
    });
});
