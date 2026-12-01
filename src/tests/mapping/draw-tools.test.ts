// @vitest-environment jsdom
import Feature from 'ol/Feature.js';
import OLMap from 'ol/Map.js';
import View from 'ol/View.js';
import Point from 'ol/geom/Point.js';
import Polygon from 'ol/geom/Polygon.js';
import { fromLonLat } from 'ol/proj.js';
import Draw, { DrawEvent } from 'ol/interaction/Draw.js';
import type Layer from 'ol/layer/Layer.js';
import VectorLayer from 'ol/layer/Vector.js';
import BaseEvent from 'ol/events/Event.js';
import Style from 'ol/style/Style.js';
import VectorSource from 'ol/source/Vector.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import { DrawTools, TurfGisTools } from '@/components/mapping';
import type { DrawToolsOptions, GisTools } from '@/components/mapping';

const created: DrawTools[] = [];

beforeEach(stubResizeObserver);

afterEach(() => {
    // The tools listen to the document while they draw.
    for (const tools of created.splice(0)) {
        tools.stop();
        tools.stopSelect();
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const create = (
    options: DrawToolsOptions = {},
    gisTools: GisTools = new TurfGisTools()
) => {
    const map = new OLMap({
        view: new View({ projection: 'EPSG:3857', center: [0, 0], zoom: 2 }),
    });
    const tools = new DrawTools(map, gisTools, options);
    created.push(tools);
    const layer = map.getLayers().getArray()[0] as VectorLayer<VectorSource>;
    const source = layer.getSource()!;
    /** The draw interaction that is on the map, if any. */
    const interaction = (): Draw | undefined =>
        map
            .getInteractions()
            .getArray()
            .find((each): each is Draw => each instanceof Draw);
    /** What the tools say, by the name of the event. */
    const heard = (name: 'changed' | 'select' | 'delete' | 'drawend') => {
        const handler = vi.fn();
        tools.on(name, handler);
        return handler;
    };
    return { map, tools, layer, source, interaction, heard };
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

/** A point at a longitude and a latitude, as the map has it. */
const pointAt = (longitude: number, latitude: number): Feature<Point> =>
    new Feature(new Point(fromLonLat([longitude, latitude])));

/** How wide a feature is, in the meters of the map. */
const widthOf = (feature: Feature): number => {
    const [minX, , maxX] = feature.getGeometry()!.getExtent();
    return maxX - minX;
};

/** The user starts a figure: the draw interaction says so. */
const startSketch = (draw: Draw, feature = new Feature(new Point([0, 0]))) => {
    draw.dispatchEvent(new DrawEvent('drawstart', feature));
    return feature;
};

/** The user presses Escape, or Ctrl+Z. */
const press = (key: string, ctrl = false): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', {
        key,
        ctrlKey: ctrl,
        cancelable: true,
    });
    document.dispatchEvent(event);
    return event;
};

/** The user clicks on the map, on top of `feature` (or of nothing). */
const clickOn = (map: OLMap, layer: Layer, feature: Feature | null): void => {
    vi.spyOn(map, 'forEachFeatureAtPixel').mockImplementation(((
        _pixel: unknown,
        callback: (feature: Feature, layer: Layer) => boolean,
        options?: { layerFilter?: (layer: Layer) => boolean }
    ) => {
        if (feature && options?.layerFilter?.(layer)) {
            return callback(feature, layer);
        }
    }) as never);
    map.dispatchEvent(
        Object.assign(new BaseEvent('singleclick'), { pixel: [1, 1] })
    );
};

describe('DrawTools', () => {
    describe('its layer', () => {
        it('is on the map, with the style and the zIndex it is given', () => {
            const style = new Style({});
            const { layer } = create({ style, zIndex: 50 });

            expect(layer).toBeInstanceOf(VectorLayer);
            expect(layer.getStyle()).toBe(style);
            expect(layer.getZIndex()).toBe(50);
        });

        it('has the features of its source', () => {
            const { tools, source } = create();
            const feature = square(0, 0);

            source.addFeature(feature);

            expect(tools.features).toEqual([feature]);
        });

        it('changes its style with the style setter', () => {
            const { tools, layer } = create();
            const style = new Style({});

            tools.style = style;

            expect(layer.getStyle()).toBe(style);
        });

        it('says it changed when a feature is added or removed', () => {
            const { source, heard, tools } = create();
            const onChanged = heard('changed');
            const feature = square(0, 0);

            source.addFeature(feature);
            source.removeFeature(feature);

            expect(onChanged.mock.calls.map(([event]) => event)).toEqual([
                { type: 'add' },
                { type: 'remove' },
            ]);
            expect(tools.features).toEqual([]);
        });
    });

    describe('start()', () => {
        it('puts a draw interaction on the map, and is active', () => {
            const { tools, interaction } = create();
            expect(tools.isActive).toBe(false);

            tools.start('Polygon');

            expect(tools.isActive).toBe(true);
            expect(interaction()).toBeInstanceOf(Draw);
        });

        it('replaces the interaction it had: there is only one', () => {
            const { tools, map } = create();

            tools.start('Polygon');
            tools.start('LineString');

            const draws = map
                .getInteractions()
                .getArray()
                .filter((each) => each instanceof Draw);
            expect(draws).toHaveLength(1);
        });

        it('leaves the select mode', () => {
            const { tools } = create();
            tools.startSelect();

            tools.start('Polygon');

            expect(tools.isSelecting).toBe(false);
        });
    });

    describe('the figure that is drawn', () => {
        it('starts: it says so, and a sketch can be undone', () => {
            const { tools, interaction, heard } = create();
            const onChanged = heard('changed');
            const onStart = vi.fn();
            tools.on('drawstart', onStart);
            tools.start('Polygon');
            expect(tools.canUndo).toBe(false);

            const feature = startSketch(interaction()!);

            expect(tools.canUndo).toBe(true);
            expect(onStart).toHaveBeenCalledWith({ feature });
            expect(onChanged).toHaveBeenCalledWith({ type: 'drawstart' });
        });

        it('is aborted: it says so, and there is nothing to undo', () => {
            const { tools, interaction, heard } = create();
            const onChanged = heard('changed');
            const onAbort = vi.fn();
            tools.on('drawabort', onAbort);
            tools.start('Polygon');
            const draw = interaction()!;
            startSketch(draw);

            draw.dispatchEvent(new DrawEvent('drawabort', new Feature()));

            expect(tools.canUndo).toBe(false);
            expect(onAbort).toHaveBeenCalledWith({});
            expect(onChanged).toHaveBeenCalledWith({ type: 'drawabort' });
        });

        it('ends: the feature is a single figure, and it says so', () => {
            const { tools, interaction, heard } = create();
            const onEnd = heard('drawend');
            tools.start('Polygon');
            const draw = interaction()!;
            const feature = startSketch(draw);

            draw.dispatchEvent(new DrawEvent('drawend', feature));

            expect(feature.get('type')).toBe('single');
            expect(onEnd).toHaveBeenCalledWith({ feature });
            expect(tools.canUndo).toBe(false);
        });
    });

    describe('stop()', () => {
        it('takes the interaction off the map, and is not active', () => {
            const { tools, interaction } = create();
            tools.start('Polygon');
            const draw = interaction()!;
            const abort = vi.spyOn(draw, 'abortDrawing');

            tools.stop();

            expect(tools.isActive).toBe(false);
            expect(interaction()).toBeUndefined();
            // It aborts the sketch itself, and leaving the map aborts it too.
            expect(abort).toHaveBeenCalled();
        });

        it('does nothing when it is not drawing', () => {
            const { tools } = create();

            expect(() => tools.stop()).not.toThrow();
            expect(tools.isActive).toBe(false);
        });
    });

    describe('undo() and cancel()', () => {
        it('undo takes the last vertex off the sketch', () => {
            const { tools, interaction } = create();
            tools.start('Polygon');
            const draw = interaction()!;
            const removeLast = vi
                .spyOn(draw, 'removeLastPoint')
                .mockImplementation(() => {});
            startSketch(draw);

            tools.undo();

            expect(removeLast).toHaveBeenCalledTimes(1);
        });

        it('undo does nothing without a sketch, or when it is not drawing', () => {
            const { tools, interaction } = create();
            expect(() => tools.undo()).not.toThrow();
            tools.start('Polygon');
            const removeLast = vi.spyOn(interaction()!, 'removeLastPoint');

            tools.undo();

            expect(removeLast).not.toHaveBeenCalled();
        });

        it('cancel aborts the sketch and keeps drawing', () => {
            const { tools, interaction } = create();
            tools.start('Polygon');
            const abort = vi.spyOn(interaction()!, 'abortDrawing');

            tools.cancel();

            expect(abort).toHaveBeenCalledTimes(1);
            expect(tools.isActive).toBe(true);
        });
    });

    describe('the keyboard, while it draws', () => {
        it('Escape cancels the sketch', () => {
            const { tools, interaction } = create();
            tools.start('Polygon');
            const abort = vi.spyOn(interaction()!, 'abortDrawing');

            press('Escape');

            expect(abort).toHaveBeenCalledTimes(1);
        });

        it('Ctrl+Z undoes the last vertex, and the browser does not undo', () => {
            const { tools, interaction } = create();
            tools.start('Polygon');
            const draw = interaction()!;
            const removeLast = vi
                .spyOn(draw, 'removeLastPoint')
                .mockImplementation(() => {});
            startSketch(draw);

            const event = press('z', true);

            expect(removeLast).toHaveBeenCalledTimes(1);
            expect(event.defaultPrevented).toBe(true);
        });

        it('does not listen once it has stopped', () => {
            const { tools, interaction } = create();
            tools.start('Polygon');
            const draw = interaction()!;
            const abort = vi.spyOn(draw, 'abortDrawing');
            tools.stop();
            abort.mockClear();

            press('Escape');

            expect(abort).not.toHaveBeenCalled();
        });

        it('does not listen before it starts', () => {
            const { tools } = create();
            const cancel = vi.spyOn(tools, 'cancel');

            press('Escape');

            expect(cancel).not.toHaveBeenCalled();
        });
    });

    describe('selecting', () => {
        it('startSelect() enters the select mode, and stops drawing', () => {
            const { tools } = create();
            tools.start('Polygon');

            tools.startSelect();

            expect(tools.isSelecting).toBe(true);
            expect(tools.isActive).toBe(false);
        });

        it('a click on a feature of its layer selects it, with the select style', () => {
            const selectStyle = new Style({});
            const { tools, map, layer, source, heard } = create({
                selectStyle,
            });
            const feature = square(0, 0);
            source.addFeature(feature);
            const onSelect = heard('select');
            const onChanged = heard('changed');
            tools.startSelect();

            clickOn(map, layer, feature);

            expect(tools.selected).toEqual([feature]);
            expect(feature.getStyle()).toBe(selectStyle);
            expect(onSelect).toHaveBeenCalledWith({ features: [feature] });
            expect(onChanged).toHaveBeenCalledWith({ type: 'select' });
        });

        it('a click on a feature that is selected unselects it, and gives it its style back', () => {
            const { tools, map, layer, source } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            tools.startSelect();
            clickOn(map, layer, feature);

            clickOn(map, layer, feature);

            expect(tools.selected).toEqual([]);
            expect(feature.getStyle()).toBeFalsy();
        });

        it('a click on nothing does nothing', () => {
            const { tools, map, layer, heard } = create();
            const onSelect = heard('select');
            tools.startSelect();

            clickOn(map, layer, null);

            expect(onSelect).not.toHaveBeenCalled();
        });

        it('looks for the features of its own layer only', () => {
            const { tools, map, layer, source } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            tools.startSelect();
            const other = new VectorLayer({ source: new VectorSource() });

            // The click is on a feature of another layer: it is not selected.
            clickOn(map, other, feature);

            expect(tools.selected).toEqual([]);
            expect(layer).not.toBe(other);
        });

        it('stopSelect() leaves the mode and clears the selection', () => {
            const { tools, map, layer, source, heard } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            tools.startSelect();
            clickOn(map, layer, feature);
            const onSelect = heard('select');

            tools.stopSelect();

            expect(tools.isSelecting).toBe(false);
            expect(tools.selected).toEqual([]);
            expect(feature.getStyle()).toBeFalsy();
            expect(onSelect).toHaveBeenCalledWith({ features: [] });
        });

        it('does not select once the mode is left', () => {
            const { tools, map, layer, source } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            tools.startSelect();
            tools.stopSelect();

            clickOn(map, layer, feature);

            expect(tools.selected).toEqual([]);
        });

        it('has a new select style take hold of what is selected', () => {
            const { tools, map, layer, source } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            tools.startSelect();
            clickOn(map, layer, feature);
            const style = new Style({});

            tools.selectStyle = style;

            expect(feature.getStyle()).toBe(style);
        });
    });

    describe('deleting', () => {
        it('deleteFeature() takes a feature off the layer and says so', () => {
            const { tools, source, heard } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            const onDelete = heard('delete');

            tools.deleteFeature(feature);

            expect(tools.features).toEqual([]);
            expect(onDelete).toHaveBeenCalledWith({ feature });
        });

        it('deleteFeature() unselects a feature that was selected', () => {
            const { tools, map, layer, source, heard } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            tools.startSelect();
            clickOn(map, layer, feature);
            const onSelect = heard('select');

            tools.deleteFeature(feature);

            expect(tools.selected).toEqual([]);
            expect(onSelect).toHaveBeenCalledWith({ features: [] });
        });

        it('deleteFeature() does nothing for a feature that is not on its layer: no event', () => {
            const { tools, source, heard } = create();
            const onDelete = heard('delete');
            const here = square(0, 0);
            source.addFeature(here);

            tools.deleteFeature(square(5000, 5000));

            expect(onDelete).not.toHaveBeenCalled();
            expect(tools.features).toEqual([here]);
        });

        it('deleteSelected() deletes the features that are selected, and only those', () => {
            const { tools, map, layer, source, heard } = create();
            const kept = square(0, 0);
            const gone = square(5000, 5000);
            source.addFeatures([kept, gone]);
            tools.startSelect();
            clickOn(map, layer, gone);
            const onDelete = heard('delete');

            tools.deleteSelected();

            expect(tools.features).toEqual([kept]);
            expect(onDelete).toHaveBeenCalledTimes(1);
            expect(onDelete).toHaveBeenCalledWith({ feature: gone });
        });
    });

    describe('merge()', () => {
        it('has nothing to merge without features', () => {
            const { tools } = create();

            expect(tools.merge()).toBeNull();
        });

        it('has nothing to merge from features without a geometry, and leaves the layer as it is', () => {
            const { tools, source } = create();
            const empty = new Feature();
            source.addFeature(empty);

            expect(tools.merge()).toBeNull();
            expect(tools.features).toEqual([empty]);
        });

        it('joins what overlaps, leaves the rest apart, and replaces the layer with the result', () => {
            const { tools, source } = create();
            source.addFeatures([
                square(0, 0),
                square(500, 500),
                square(100000, 100000),
            ]);

            const merged = tools.merge()!;

            expect(merged).toHaveLength(2);
            expect(merged.map((each) => each.get('type'))).toEqual([
                'merged',
                'merged',
            ]);
            expect(tools.features).toEqual(merged);
            expect(tools.merged).toEqual(merged);
        });

        it('clears the selection', () => {
            const { tools, map, layer, source, heard } = create();
            const feature = square(0, 0);
            source.addFeatures([feature, square(500, 500)]);
            tools.startSelect();
            clickOn(map, layer, feature);
            const onSelect = heard('select');

            tools.merge();

            expect(tools.selected).toEqual([]);
            expect(onSelect).toHaveBeenCalledWith({ features: [] });
        });
    });

    describe('merged', () => {
        it('has only the features that are the result of a merge', () => {
            const { tools, source } = create();
            const single = square(0, 0);
            single.set('type', 'single');
            const merged = square(5000, 5000);
            merged.set('type', 'merged');
            source.addFeatures([single, merged]);

            expect(tools.merged).toEqual([merged]);
        });
    });

    describe('clear()', () => {
        it('takes every feature off the layer, and clears the selection', () => {
            const { tools, map, layer, source, heard } = create();
            const feature = square(0, 0);
            source.addFeatures([feature, square(5000, 5000)]);
            tools.startSelect();
            clickOn(map, layer, feature);
            const onSelect = heard('select');

            tools.clear();

            expect(tools.features).toEqual([]);
            expect(tools.selected).toEqual([]);
            expect(onSelect).toHaveBeenCalledWith({ features: [] });
        });
    });

    describe('destroy()', () => {
        it('takes its layer off the map', () => {
            const { tools, map, layer } = create();

            tools.destroy();

            expect(map.getLayers().getArray()).not.toContain(layer);
        });

        it('stops drawing: the interaction is off the map, and the keyboard is not listened to', () => {
            const { tools, interaction } = create();
            tools.start('Polygon');
            const abort = vi.spyOn(interaction()!, 'abortDrawing');

            tools.destroy();
            abort.mockClear();
            press('Escape');

            expect(tools.isActive).toBe(false);
            expect(interaction()).toBeUndefined();
            expect(abort).not.toHaveBeenCalled();
        });

        it('leaves the select mode, and a click on the map selects nothing', () => {
            const { tools, map, layer, source } = create();
            const feature = square(0, 0);
            source.addFeature(feature);
            tools.startSelect();

            tools.destroy();
            clickOn(map, layer, feature);

            expect(tools.isSelecting).toBe(false);
            expect(tools.selected).toEqual([]);
        });

        it('stops listening to its source: it does not say it changed any more', () => {
            const { tools, source, heard } = create();
            const onChanged = heard('changed');

            tools.destroy();
            source.addFeature(square(0, 0));

            expect(onChanged).not.toHaveBeenCalled();
        });
    });

    describe('buffer()', () => {
        it('draws a polygon around each point of the layer, of type buffer', async () => {
            const { tools, source } = create();
            source.addFeatures([pointAt(-75.7, 45.4), pointAt(-79.4, 43.7)]);

            const buffers = await tools.buffer(1, 'kilometers');

            expect(buffers).toHaveLength(2);
            for (const buffer of buffers) {
                expect(buffer.getGeometry()?.getType()).toBe('Polygon');
                expect(buffer.get('type')).toBe('buffer');
            }
            // The two points are still there, with their polygons.
            expect(tools.features).toHaveLength(4);
        });

        it('says the layer changed for each polygon it adds', async () => {
            const { tools, source, heard } = create();
            source.addFeatures([pointAt(-75.7, 45.4), pointAt(-79.4, 43.7)]);
            const onChanged = heard('changed');

            await tools.buffer(1, 'kilometers');

            expect(onChanged.mock.calls.map(([event]) => event)).toEqual([
                { type: 'add' },
                { type: 'add' },
            ]);
        });

        it('draws it as far from the point as it is told: twice the distance, twice as wide', async () => {
            const { tools, source } = create();
            source.addFeature(pointAt(-75.7, 45.4));
            const [near] = await tools.buffer(1, 'kilometers');
            const [far] = await tools.buffer(2, 'kilometers');

            expect(widthOf(far) / widthOf(near)).toBeCloseTo(2, 1);
        });

        it('measures in the unit it is told', async () => {
            const { tools, source } = create();
            source.addFeature(pointAt(-75.7, 45.4));
            const [kilometers] = await tools.buffer(1, 'kilometers');
            const [miles] = await tools.buffer(1, 'miles');

            // A mile is 1.609 kilometres.
            expect(widthOf(miles) / widthOf(kilometers)).toBeCloseTo(1.609, 1);
        });

        it('buffers only the points that are selected, if some are', async () => {
            const { tools, map, layer, source } = create();
            const chosen = pointAt(-75.7, 45.4);
            source.addFeatures([chosen, pointAt(-79.4, 43.7)]);
            tools.startSelect();
            clickOn(map, layer, chosen);

            const buffers = await tools.buffer(1, 'kilometers');

            expect(buffers).toHaveLength(1);
        });

        it('buffers every point when nothing is selected', async () => {
            const { tools, source } = create();
            source.addFeatures([
                pointAt(-75.7, 45.4),
                pointAt(-79.4, 43.7),
                pointAt(-73.6, 45.5),
            ]);

            expect(await tools.buffer(1, 'kilometers')).toHaveLength(3);
        });

        it('leaves out what is not a point, selected or not', async () => {
            const { tools, map, layer, source } = create();
            const area = square(0, 0);
            source.addFeatures([area, pointAt(-75.7, 45.4)]);

            expect(await tools.buffer(1, 'kilometers')).toHaveLength(1);

            tools.startSelect();
            clickOn(map, layer, area);
            // Something is selected, and it is not a point: there is nothing to buffer.
            expect(await tools.buffer(1, 'kilometers')).toEqual([]);
        });

        it('has nothing to do on a layer with no points', async () => {
            const { tools, source } = create();
            source.addFeature(square(0, 0));

            expect(await tools.buffer(1, 'kilometers')).toEqual([]);
            expect(tools.features).toHaveLength(1);
        });

        it('asks the GIS tools for each point, in longitude and latitude, with the distance and the unit', async () => {
            const bufferPoint = vi.fn().mockResolvedValue(null);
            const { tools, source } = create({}, {
                bufferPoint,
            } as unknown as GisTools);
            source.addFeature(pointAt(-75.7, 45.4));

            await tools.buffer(5, 'miles');

            expect(bufferPoint).toHaveBeenCalledTimes(1);
            const [request] = bufferPoint.mock.calls[0];
            expect(request.distance).toBe(5);
            expect(request.unit).toBe('miles');
            expect(request.feature.type).toBe('Feature');
            expect(request.feature.geometry.type).toBe('Point');
            expect(request.feature.geometry.coordinates[0]).toBeCloseTo(
                -75.7,
                5
            );
            expect(request.feature.geometry.coordinates[1]).toBeCloseTo(
                45.4,
                5
            );
        });

        it('leaves out a point that the GIS tools give no polygon for', async () => {
            const bufferPoint = vi.fn().mockResolvedValue(null);
            const { tools, source } = create({}, {
                bufferPoint,
            } as unknown as GisTools);
            source.addFeature(pointAt(-75.7, 45.4));

            expect(await tools.buffer(1, 'kilometers')).toEqual([]);
            expect(tools.features).toHaveLength(1);
        });

        it('can be merged afterwards: polygons that overlap become one', async () => {
            const { tools, source } = create();
            // Two points 1 km apart, buffered at 1 km: the polygons overlap.
            source.addFeatures([pointAt(-75.7, 45.4), pointAt(-75.7, 45.409)]);
            await tools.buffer(1, 'kilometers');

            const merged = tools.merge()!;

            // One polygon for the two buffers (they overlap) that also holds the points.
            const polygons = merged.filter(
                (feature) => feature.getGeometry()?.getType() !== 'Point'
            );
            expect(polygons).toHaveLength(1);
        });
    });
});
