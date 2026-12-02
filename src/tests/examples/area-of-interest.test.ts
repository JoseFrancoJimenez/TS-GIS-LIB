// @vitest-environment jsdom
import type { Point as GeoPoint, Polygon as GeoPolygon } from 'geojson';
import Feature from 'ol/Feature.js';
import type OLMap from 'ol/Map.js';
import BaseEvent from 'ol/events/Event.js';
import Circle from 'ol/geom/Circle.js';
import Point from 'ol/geom/Point.js';
import Polygon from 'ol/geom/Polygon.js';
import Draw, { DrawEvent } from 'ol/interaction/Draw.js';
import type Layer from 'ol/layer/Layer.js';
import type VectorLayer from 'ol/layer/Vector.js';
import { fromLonLat } from 'ol/proj.js';
import type VectorSource from 'ol/source/Vector.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from '../mapping/stub-resize-observer';
import { State } from '../../examples/app/state';
import { AreaOfInterest } from '../../examples/app/ui/area-of-interest';
import { OlLibMap } from '@/components/mapping';
import type { DrawTools, PolygonFeature } from '@/components/mapping';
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
    const state = new State();
    const widget = new AreaOfInterest();
    widget.state = state;
    document.body.appendChild(widget);
    widget.configure({ map });
    const tools = createDrawTools.mock.results[0].value as DrawTools;
    const aoiChanged = vi.fn();
    state.on('aoiChanged', aoiChanged);

    const named = <T extends HTMLElement>(name: string): T =>
        widget.elems[name] as T;
    return {
        map,
        widget,
        state,
        tools,
        aoiChanged,
        source: map.figures().getSource()!,
        distance: named<HTMLInputElement>('distance'),
        unit: named<HTMLSelectElement>('unit'),
        undo: named<Button>('undo'),
        select: named<ToggleButton>('select'),
        remove: named<Button>('remove'),
        bufferSelected: named<Button>('bufferSelected'),
        apply: named<Button>('apply'),
        clear: named<Button>('clear'),
        message: named('message'),
    };
};

/** A square with its lower left corner at `x`, `y`, in meters, that is drawn and not applied. */
const draft = (x: number, y: number, size = 1000): Feature<Polygon> => {
    const feature = new Feature(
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
    feature.set('type', 'single');
    return feature;
};

/** What the GIS tools give for a buffer: a square around the point where the map starts (lon/lat). */
const AREA: PolygonFeature = {
    type: 'Feature',
    properties: {},
    geometry: {
        type: 'Polygon',
        coordinates: [
            [
                [-0.01, -0.01],
                [0.01, -0.01],
                [0.01, 0.01],
                [-0.01, 0.01],
                [-0.01, -0.01],
            ],
        ],
    },
};

/** The user clicks the map while Buffer is the shape: OpenLayers ends the point, and then puts it on the layer. */
const drawPoint = (
    map: ProbeMap,
    source: VectorSource,
    at: number[] = [0, 0]
): Feature<Point> => {
    const point = new Feature(new Point(at));
    map.interaction()!.dispatchEvent(new DrawEvent('drawend', point));
    source.addFeature(point);
    return point;
};

/** Lets what is asynchronous go on. */
const flush = (): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve));

/** The radio button of a shape. */
const shapeButton = (widget: AreaOfInterest, shape: string): HTMLInputElement =>
    widget.elems.shapes.querySelector(`input[value="${shape}"]`)!;

describe('AreaOfInterest', () => {
    describe('without a map', () => {
        it('has nothing to use, and says that there is no area of interest', () => {
            const widget = document.body.appendChild(new AreaOfInterest());
            const {
                undo,
                select,
                remove,
                bufferSelected,
                apply,
                clear,
                message,
            } = widget.elems;

            for (const button of [
                undo,
                select,
                remove,
                bufferSelected,
                apply,
                clear,
            ]) {
                expect((button as Button).disabled).toBe(true);
            }
            expect(message.textContent).toBe('No area of interest selected.');
            expect(widget.active).toBe(false);
        });

        it('does nothing when it is told to start', () => {
            const widget = document.body.appendChild(new AreaOfInterest());

            expect(() => widget.start()).not.toThrow();
            expect(widget.active).toBe(false);
        });
    });

    describe('with a map', () => {
        it('draws on a layer of its own, over the layers of the map', () => {
            const { map } = create();

            expect(map.figures().getZIndex()).toBe(1000);
        });

        it('has nothing to undo, select, delete, buffer, apply or clear at the start', () => {
            const {
                undo,
                select,
                remove,
                bufferSelected,
                apply,
                clear,
                message,
            } = create();

            expect(
                [undo, select, remove, bufferSelected, apply, clear].map(
                    (b) => b.disabled
                )
            ).toEqual([true, true, true, true, true, true]);
            expect(message.textContent).toBe('No area of interest selected.');
        });

        it('draws nothing until it is told to start', () => {
            const { widget, tools } = create();

            expect(tools.isActive).toBe(false);
            expect(widget.active).toBe(false);
        });
    });

    describe('start() and stop()', () => {
        it('start() draws the shape that is picked: a polygon at first', () => {
            const { widget, tools, map } = create();
            const start = vi.spyOn(tools, 'start');

            widget.start();

            expect(start).toHaveBeenCalledWith('Polygon');
            expect(widget.active).toBe(true);
            expect(map.interaction()).toBeInstanceOf(Draw);
        });

        it('picking the circle draws circles from then on', () => {
            const { widget, tools } = create();
            widget.start();
            const start = vi.spyOn(tools, 'start');

            shapeButton(widget, 'Circle').click();

            expect(widget.shape).toBe('Circle');
            expect(start).toHaveBeenCalledWith('Circle');
        });

        it('the shape that was picked is the one that start() draws', () => {
            const { widget, tools } = create();
            shapeButton(widget, 'Circle').click();
            const start = vi.spyOn(tools, 'start');

            widget.start();

            expect(start).toHaveBeenCalledWith('Circle');
        });

        it('picking a shape does not start drawing if the tool was not started', () => {
            const { widget, tools } = create();

            shapeButton(widget, 'Circle').click();

            expect(tools.isActive).toBe(false);
        });

        it('stop() turns drawing off, and what was drawn stays', () => {
            const { widget, tools, source } = create();
            widget.start();
            source.addFeature(draft(0, 0));

            widget.stop();

            expect(widget.active).toBe(false);
            expect(tools.isActive).toBe(false);
            expect(tools.features).toHaveLength(1);
        });

        it('stop() also leaves the select mode', () => {
            const { widget, tools, source, select } = create();
            source.addFeature(draft(0, 0));
            widget.start();
            select.click();
            expect(tools.isSelecting).toBe(true);

            widget.stop();

            expect(tools.isSelecting).toBe(false);
            expect(select.pressed).toBe(false);
        });
    });

    describe('Undo', () => {
        it('is on while a shape is being drawn, and off before and after', () => {
            const { widget, map, undo } = create();
            widget.start();
            expect(undo.disabled).toBe(true);

            const sketch = new Feature(new Point([0, 0]));
            map.interaction()!.dispatchEvent(
                new DrawEvent('drawstart', sketch)
            );
            expect(undo.disabled).toBe(false);

            map.interaction()!.dispatchEvent(
                new DrawEvent('drawabort', sketch)
            );
            expect(undo.disabled).toBe(true);
        });

        it('takes the last point of the shape off', () => {
            const { widget, map, undo } = create();
            widget.start();
            map.interaction()!.dispatchEvent(
                new DrawEvent('drawstart', new Feature(new Point([0, 0])))
            );
            const removeLast = vi
                .spyOn(map.interaction()!, 'removeLastPoint')
                .mockImplementation(() => {});

            undo.click();

            expect(removeLast).toHaveBeenCalledTimes(1);
        });
    });

    describe('Select and Delete', () => {
        it('Select is off while there is nothing drawn', () => {
            const { widget, select } = create();
            widget.start();

            expect(select.disabled).toBe(true);
        });

        it('Select enters the mode, and pressing it again goes back to drawing', () => {
            const { widget, tools, source, select } = create();
            source.addFeature(draft(0, 0));
            widget.start();

            select.click();
            expect(tools.isSelecting).toBe(true);
            expect(tools.isActive).toBe(false);
            expect(select.pressed).toBe(true);

            select.click();
            expect(tools.isSelecting).toBe(false);
            expect(tools.isActive).toBe(true);
            expect(select.pressed).toBe(false);
        });

        it('Delete is on while something is selected, and removes it', () => {
            const { widget, map, tools, source, select, remove } = create();
            const keep = draft(0, 0);
            const gone = draft(5000, 5000);
            source.addFeatures([keep, gone]);
            widget.start();
            select.click();
            expect(remove.disabled).toBe(true);

            map.clickOn(gone);
            expect(remove.disabled).toBe(false);
            remove.click();

            expect(tools.features).toEqual([keep]);
            expect(remove.disabled).toBe(true);
        });

        it('leaves the select mode and draws again when nothing is left to select', () => {
            const { widget, map, tools, source, select, remove } = create();
            const only = draft(0, 0);
            source.addFeature(only);
            widget.start();
            select.click();
            map.clickOn(only);

            remove.click();

            expect(tools.features).toEqual([]);
            expect(tools.isSelecting).toBe(false);
            expect(tools.isActive).toBe(true);
            expect(select.pressed).toBe(false);
        });
    });

    describe('Apply', () => {
        it('is on when there is something drawn that is not applied', () => {
            const { source, apply } = create();
            expect(apply.disabled).toBe(true);

            source.addFeature(draft(0, 0));

            expect(apply.disabled).toBe(false);
        });

        it('joins what is drawn: shapes that overlap become one area, and it is the area of interest', () => {
            const { source, apply, tools, state, aoiChanged } = create();
            source.addFeatures([draft(0, 0), draft(500, 500)]);

            apply.click();

            expect(tools.features).toHaveLength(1);
            expect(tools.features[0].get('type')).toBe('merged');
            expect(state.getAOI()?.type).toBe('Polygon');
            expect(aoiChanged).toHaveBeenCalledTimes(1);
            expect(aoiChanged.mock.calls[0][0].aoi.type).toBe('Polygon');
        });

        it('keeps the shapes that do not touch as areas of their own: the area is all of them', () => {
            const { source, apply, tools, state } = create();
            source.addFeatures([draft(0, 0), draft(100000, 100000)]);

            apply.click();

            expect(tools.features).toHaveLength(2);
            expect(state.getAOI()?.type).toBe('MultiPolygon');
        });

        it('says there is an area of interest, and has nothing more to apply', () => {
            const { source, apply, message } = create();
            source.addFeature(draft(0, 0));

            apply.click();

            expect(message.textContent).toBe('Area of interest applied.');
            expect(
                message.classList.contains('area-of-interest__message--applied')
            ).toBe(true);
            expect(apply.disabled).toBe(true);
        });

        it('replaces the area that was applied with what is drawn after it, together with it', () => {
            const { source, apply, tools, state } = create();
            source.addFeature(draft(0, 0));
            apply.click();
            source.addFeature(draft(100000, 100000));

            apply.click();

            expect(tools.merged).toHaveLength(2);
            expect(state.getAOI()?.type).toBe('MultiPolygon');
        });

        it('keeps drawing after it', () => {
            const { widget, source, apply, tools } = create();
            widget.start();
            source.addFeature(draft(0, 0));

            apply.click();

            expect(tools.isActive).toBe(true);
        });

        it('keeps the select mode, if it was on', () => {
            const { widget, source, select, apply, tools } = create();
            widget.start();
            source.addFeature(draft(0, 0));
            select.click();

            apply.click();

            expect(tools.isSelecting).toBe(true);
            expect(select.pressed).toBe(true);
        });
    });

    describe('when an applied area is deleted', () => {
        /** Two areas that are applied, and the select mode on. */
        const applied = () => {
            const created = create();
            created.source.addFeatures([draft(0, 0), draft(100000, 100000)]);
            created.widget.start();
            created.apply.click();
            created.select.click();
            return created;
        };

        it('the area of interest is what is left of them', () => {
            const { map, tools, remove, state } = applied();
            const [first] = tools.features;

            map.clickOn(first);
            remove.click();

            expect(state.getAOI()?.type).toBe('Polygon');
        });

        it('there is none when no area is left', () => {
            const { map, tools, remove, state, aoiChanged, message } =
                applied();

            for (const feature of [...tools.features]) {
                map.clickOn(feature);
            }
            remove.click();

            expect(state.getAOI()).toBeNull();
            expect(aoiChanged).toHaveBeenLastCalledWith({ aoi: null });
            expect(message.textContent).toBe('No area of interest selected.');
        });

        it('a shape that was not applied goes without touching the area of interest', () => {
            const { map, source, select, remove, aoiChanged, widget } =
                create();
            const drawn = draft(0, 0);
            source.addFeature(drawn);
            widget.start();
            select.click();
            map.clickOn(drawn);

            remove.click();

            expect(aoiChanged).not.toHaveBeenCalled();
        });
    });

    describe('Clear', () => {
        it('is on when there is anything, and removes every shape', () => {
            const { source, clear, tools } = create();
            expect(clear.disabled).toBe(true);
            source.addFeatures([draft(0, 0), draft(5000, 5000)]);
            expect(clear.disabled).toBe(false);

            clear.click();

            expect(tools.features).toEqual([]);
            expect(clear.disabled).toBe(true);
        });

        it('takes the area of interest away if there was one', () => {
            const { source, apply, clear, state, aoiChanged } = create();
            source.addFeature(draft(0, 0));
            apply.click();

            clear.click();

            expect(state.getAOI()).toBeNull();
            expect(aoiChanged).toHaveBeenLastCalledWith({ aoi: null });
        });

        it('leaves the state alone if there was no area of interest', () => {
            const { source, clear, aoiChanged } = create();
            source.addFeature(draft(0, 0));

            clear.click();

            expect(aoiChanged).not.toHaveBeenCalled();
        });

        it('cancels the shape that is being drawn', () => {
            const { widget, tools, map, clear } = create();
            widget.start();
            map.interaction()!.dispatchEvent(
                new DrawEvent('drawstart', new Feature(new Point([0, 0])))
            );
            const cancel = vi.spyOn(tools, 'cancel');
            expect(clear.disabled).toBe(false);

            clear.click();

            expect(cancel).toHaveBeenCalledTimes(1);
        });
    });

    describe('Buffer', () => {
        /** Buffer is the shape, and drawing is on; the GIS tools give `AREA` for a buffer. */
        const buffering = () => {
            const created = create();
            shapeButton(created.widget, 'Point').click();
            created.widget.start();
            const buffer = vi
                .spyOn(created.widget.gisTools, 'buffer')
                .mockResolvedValue(AREA);
            return { ...created, buffer };
        };

        it('is a shape: picking it draws points', () => {
            const { widget, tools } = create();
            widget.start();
            const start = vi.spyOn(tools, 'start');

            shapeButton(widget, 'Point').click();

            expect(start).toHaveBeenCalledWith('Point');
        });

        it('starts at a kilometer', () => {
            const { distance, unit } = create();

            expect(distance.value).toBe('1');
            expect(unit.value).toBe('kilometers');
        });

        it('has a distance and a unit that are on with a map, whatever the shape', () => {
            const { widget, distance, unit } = create();
            expect([distance.disabled, unit.disabled]).toEqual([false, false]);

            shapeButton(widget, 'Point').click();
            shapeButton(widget, 'Circle').click();

            expect([distance.disabled, unit.disabled]).toEqual([false, false]);
        });

        it('has them off without a map', () => {
            const { widget, distance, unit } = create();
            shapeButton(widget, 'Point').click();

            widget.configure({ map: null });

            expect([distance.disabled, unit.disabled]).toEqual([true, true]);
        });

        it('asks the GIS tools for the area around the point, at the distance and in the unit that are picked', () => {
            const { map, source, distance, unit, buffer } = buffering();
            distance.value = '2.5';
            unit.value = 'miles';

            drawPoint(map, source, fromLonLat([-75.7, 45.4]));

            expect(buffer).toHaveBeenCalledTimes(1);
            const request = buffer.mock.calls[0][0];
            expect(request.distance).toBe(2.5);
            expect(request.unit).toBe('miles');
            expect(request.feature.geometry.type).toBe('Point');
            const [longitude, latitude] = (request.feature.geometry as GeoPoint)
                .coordinates;
            expect(longitude).toBeCloseTo(-75.7);
            expect(latitude).toBeCloseTo(45.4);
        });

        it('turns the point into that area, a figure like the others: drawn, and not applied', async () => {
            const { map, source, tools } = buffering();

            const point = drawPoint(map, source);
            await flush();

            expect(point.getGeometry()?.getType()).toBe('Polygon');
            expect(point.get('type')).toBe('single');
            expect(tools.features).toEqual([point]);
        });

        it('makes the area with Turf unless the page gives other GIS tools', async () => {
            const { widget, map, source } = create();
            shapeButton(widget, 'Point').click();
            widget.start();

            const point = drawPoint(map, source, fromLonLat([-75.7, 45.4]));

            await vi.waitFor(() =>
                expect(point.getGeometry()?.getType()).toBe('Polygon')
            );
        });

        it('lets Apply join it, and it is the area of interest', async () => {
            const { map, source, apply, state } = buffering();
            const point = drawPoint(map, source);
            await flush();

            apply.click();

            expect(point.get('type')).toBe('single');
            expect(state.getAOI()?.type).toBe('Polygon');
        });

        it('keeps Apply off until the area is there', async () => {
            const { map, source, apply, buffer } = buffering();
            let finish!: (area: PolygonFeature) => void;
            buffer.mockReturnValue(
                new Promise((resolve) => {
                    finish = resolve;
                })
            );

            drawPoint(map, source);
            expect(apply.disabled).toBe(true);

            finish(AREA);
            await flush();

            expect(apply.disabled).toBe(false);
        });

        it('leaves a polygon that is drawn alone', async () => {
            const { map, source, buffer } = buffering();
            const polygon = draft(0, 0);
            map.interaction()!.dispatchEvent(new DrawEvent('drawend', polygon));
            source.addFeature(polygon);
            await flush();

            expect(buffer).not.toHaveBeenCalled();
            expect(polygon.getGeometry()?.getType()).toBe('Polygon');
        });

        describe('when it cannot be drawn', () => {
            it('takes the point away and says why, if the GIS tools fail', async () => {
                const { map, source, tools, apply, message, buffer } =
                    buffering();
                buffer.mockRejectedValue(new Error('boom'));

                drawPoint(map, source);
                await flush();

                expect(tools.features).toEqual([]);
                expect(message.textContent).toBe(
                    'The buffer could not be drawn: boom'
                );
                expect(
                    message.classList.contains(
                        'area-of-interest__message--problem'
                    )
                ).toBe(true);
                expect(apply.disabled).toBe(true);
            });

            it('takes the point away if there is no area around it', async () => {
                const { map, source, tools, message, buffer } = buffering();
                buffer.mockResolvedValue(null);

                drawPoint(map, source);
                await flush();

                expect(tools.features).toEqual([]);
                expect(message.textContent).toBe(
                    'The buffer could not be drawn: there is no area around it.'
                );
            });

            it.each(['0', '-3', ''])(
                'takes the point away, without asking the GIS tools, if the distance is "%s"',
                async (value) => {
                    const { map, source, tools, distance, message, buffer } =
                        buffering();
                    distance.value = value;

                    drawPoint(map, source);
                    await flush();

                    expect(buffer).not.toHaveBeenCalled();
                    expect(tools.features).toEqual([]);
                    expect(message.textContent).toBe(
                        'The buffer could not be drawn: the distance must be greater than zero.'
                    );
                }
            );

            it('is not said any more after the next buffer', async () => {
                const { map, source, message, buffer } = buffering();
                buffer.mockRejectedValueOnce(new Error('boom'));
                drawPoint(map, source);
                await flush();

                drawPoint(map, source);
                await flush();

                expect(message.textContent).toBe(
                    'No area of interest selected.'
                );
                expect(
                    message.classList.contains(
                        'area-of-interest__message--problem'
                    )
                ).toBe(false);
            });

            it('is not said any more after Apply', async () => {
                const { map, source, apply, message, buffer } = buffering();
                buffer.mockRejectedValue(new Error('boom'));
                drawPoint(map, source);
                await flush();
                source.addFeature(draft(0, 0));

                apply.click();

                expect(message.textContent).toBe('Area of interest applied.');
            });

            it('is not said any more after Clear', async () => {
                const { map, source, clear, message, buffer } = buffering();
                buffer.mockRejectedValue(new Error('boom'));
                drawPoint(map, source);
                await flush();
                source.addFeature(draft(0, 0));

                clear.click();

                expect(message.textContent).toBe(
                    'No area of interest selected.'
                );
            });
        });

        it('does not break when the map is let go of while the area is made', async () => {
            const { widget, map, source, message, buffer } = buffering();
            let finish!: (area: PolygonFeature) => void;
            buffer.mockReturnValue(
                new Promise((resolve) => {
                    finish = resolve;
                })
            );
            drawPoint(map, source);

            widget.configure({ map: null });
            finish(AREA);
            await flush();

            expect(message.textContent).toBe('No area of interest selected.');
        });
    });

    describe('Buffer selected', () => {
        /** Two figures are drawn, drawing is on, and the GIS tools give `AREA` for a buffer. */
        const drawn = () => {
            const created = create();
            const first = draft(0, 0);
            const second = draft(100000, 100000);
            created.source.addFeatures([first, second]);
            created.widget.start();
            created.select.click();
            const buffer = vi
                .spyOn(created.widget.gisTools, 'buffer')
                .mockResolvedValue(AREA);
            return { ...created, first, second, buffer };
        };

        /** A figure that is applied is selected, and the GIS tools give `AREA` for a buffer. */
        const applied = () => {
            const created = create();
            created.source.addFeature(draft(0, 0));
            created.widget.start();
            created.apply.click();
            created.select.click();
            const [figure] = created.tools.features;
            created.map.clickOn(figure);
            const buffer = vi
                .spyOn(created.widget.gisTools, 'buffer')
                .mockResolvedValue(AREA);
            return { ...created, figure, buffer };
        };

        /** The west edge of an area, in longitude. */
        const west = (area: GeoPolygon | null): number =>
            Math.min(...area!.coordinates[0].map(([longitude]) => longitude));

        it('is off until a figure is selected', () => {
            const { map, first, bufferSelected } = drawn();
            expect(bufferSelected.disabled).toBe(true);

            map.clickOn(first);

            expect(bufferSelected.disabled).toBe(false);
        });

        it('asks the GIS tools for the area around each figure that is selected, at the distance and in the unit that are picked', () => {
            const {
                map,
                first,
                second,
                distance,
                unit,
                bufferSelected,
                buffer,
            } = drawn();
            distance.value = '3';
            unit.value = 'feet';
            map.clickOn(first);
            map.clickOn(second);

            bufferSelected.click();

            expect(buffer).toHaveBeenCalledTimes(2);
            for (const [request] of buffer.mock.calls) {
                expect(request.distance).toBe(3);
                expect(request.unit).toBe('feet');
                expect(request.feature.geometry.type).toBe('Polygon');
            }
        });

        it('asks for a circle as the polygon that approximates it', () => {
            const { map, source, bufferSelected, buffer } = drawn();
            const circle = new Feature(new Circle([0, 0], 500));
            circle.set('type', 'single');
            source.addFeature(circle);
            map.clickOn(circle);

            bufferSelected.click();

            expect(buffer.mock.calls[0][0].feature.geometry.type).toBe(
                'Polygon'
            );
        });

        it('turns each of them into that area, and leaves the others alone: they stay drawn, and selected', async () => {
            const { map, tools, first, second, bufferSelected } = drawn();
            const untouched = second.getGeometry();
            map.clickOn(first);

            bufferSelected.click();
            await flush();

            expect(first.getGeometry()!.getExtent()[0]).toBeLessThan(0);
            expect(second.getGeometry()).toBe(untouched);
            expect(first.get('type')).toBe('single');
            expect(tools.selected).toEqual([first]);
        });

        it('keeps itself and Apply off while the area is made', async () => {
            const { map, first, apply, bufferSelected, buffer } = drawn();
            let finish!: (area: PolygonFeature) => void;
            buffer.mockReturnValue(
                new Promise((resolve) => {
                    finish = resolve;
                })
            );
            map.clickOn(first);

            bufferSelected.click();
            expect(bufferSelected.disabled).toBe(true);
            expect(apply.disabled).toBe(true);

            finish(AREA);
            await flush();

            expect(bufferSelected.disabled).toBe(false);
            expect(apply.disabled).toBe(false);
        });

        it('lets Apply join it, as a figure that is drawn', async () => {
            const { map, first, apply, bufferSelected, state } = drawn();
            map.clickOn(first);
            bufferSelected.click();
            await flush();

            apply.click();

            expect(state.getAOI()?.type).toBe('MultiPolygon');
        });

        it('does not touch the area of interest for a figure that is only drawn', async () => {
            const { map, first, bufferSelected, aoiChanged } = drawn();
            map.clickOn(first);

            bufferSelected.click();
            await flush();

            expect(aoiChanged).not.toHaveBeenCalled();
        });

        it('changes the area of interest for a figure that is applied', async () => {
            const { bufferSelected, state, aoiChanged } = applied();
            const before = west(state.getAOI() as GeoPolygon);

            bufferSelected.click();
            await flush();

            expect(aoiChanged).toHaveBeenCalledTimes(2);
            expect(west(state.getAOI() as GeoPolygon)).toBeCloseTo(-0.01, 5);
            expect(before).toBeCloseTo(0, 5);
        });

        it('does not tell the state anything if the map is let go of while the area is made', async () => {
            const { widget, bufferSelected, aoiChanged, buffer } = applied();
            let finish!: (area: PolygonFeature) => void;
            buffer.mockReturnValue(
                new Promise((resolve) => {
                    finish = resolve;
                })
            );
            bufferSelected.click();

            widget.configure({ map: null });
            finish(AREA);
            await flush();

            expect(aoiChanged).toHaveBeenCalledTimes(1);
        });

        describe('when it cannot be made', () => {
            it('leaves the figure as it was and says why, if the GIS tools fail', async () => {
                const { map, tools, first, bufferSelected, message, buffer } =
                    drawn();
                buffer.mockRejectedValue(new Error('boom'));
                const before = first.getGeometry();
                map.clickOn(first);

                bufferSelected.click();
                await flush();

                expect(first.getGeometry()).toBe(before);
                expect(tools.features).toContain(first);
                expect(message.textContent).toBe(
                    'The buffer could not be drawn: boom'
                );
                expect(
                    message.classList.contains(
                        'area-of-interest__message--problem'
                    )
                ).toBe(true);
                expect(bufferSelected.disabled).toBe(false);
            });

            it('leaves the figure as it was if there is no area around it', async () => {
                const { map, first, bufferSelected, message, buffer } = drawn();
                buffer.mockResolvedValue(null);
                const before = first.getGeometry();
                map.clickOn(first);

                bufferSelected.click();
                await flush();

                expect(first.getGeometry()).toBe(before);
                expect(message.textContent).toBe(
                    'The buffer could not be drawn: there is no area around it.'
                );
            });

            it.each(['0', '-3', ''])(
                'leaves the figure as it was, without asking the GIS tools, if the distance is "%s"',
                async (value) => {
                    const {
                        map,
                        first,
                        distance,
                        bufferSelected,
                        message,
                        buffer,
                    } = drawn();
                    distance.value = value;
                    const before = first.getGeometry();
                    map.clickOn(first);

                    bufferSelected.click();
                    await flush();

                    expect(buffer).not.toHaveBeenCalled();
                    expect(first.getGeometry()).toBe(before);
                    expect(message.textContent).toBe(
                        'The buffer could not be drawn: the distance must be greater than zero.'
                    );
                }
            );

            it('is not said any more after the next buffer', async () => {
                const { map, first, bufferSelected, message, buffer } = drawn();
                buffer.mockRejectedValueOnce(new Error('boom'));
                map.clickOn(first);
                bufferSelected.click();
                await flush();

                bufferSelected.click();
                await flush();

                expect(message.textContent).toBe(
                    'No area of interest selected.'
                );
            });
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
            const { widget, apply, select, message } = create();
            widget.start();

            widget.configure({ map: null });

            expect(apply.disabled).toBe(true);
            expect(select.disabled).toBe(true);
            expect(message.textContent).toBe('No area of interest selected.');
            expect(widget.active).toBe(false);
        });
    });
});
