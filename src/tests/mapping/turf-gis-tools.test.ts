// @vitest-environment jsdom
import type { Feature, Geometry } from 'geojson';
import { describe, expect, it } from 'vitest';
import type { PointFeature, PolygonFeature } from '@/components/mapping';
import { TurfGisTools } from '@/components/mapping';

/** A square with its lower left corner at `x`, `y`. */
const square = (x: number, y: number, size = 2): PolygonFeature => ({
    type: 'Feature',
    properties: {},
    geometry: {
        type: 'Polygon',
        coordinates: [
            [
                [x, y],
                [x + size, y],
                [x + size, y + size],
                [x, y + size],
                [x, y],
            ],
        ],
    },
});

const ottawa: PointFeature = {
    type: 'Feature',
    properties: { name: 'Ottawa' },
    geometry: { type: 'Point', coordinates: [-75.7, 45.4] },
};

/** The least and the most of the longitudes and the latitudes of a polygon. */
const boundsOf = (feature: PolygonFeature) => {
    const ring =
        feature.geometry.type === 'Polygon'
            ? feature.geometry.coordinates[0]
            : feature.geometry.coordinates[0][0];
    const longitudes = ring.map(([longitude]) => longitude);
    const latitudes = ring.map(([, latitude]) => latitude);
    return {
        width: Math.max(...longitudes) - Math.min(...longitudes),
        height: Math.max(...latitudes) - Math.min(...latitudes),
    };
};

describe('TurfGisTools', () => {
    describe('buffer()', () => {
        it('draws a polygon around a point, at the distance it is given', async () => {
            const tools = new TurfGisTools();

            const circle = await tools.buffer({
                feature: ottawa,
                distance: 1,
                unit: 'kilometers',
            });

            expect(circle?.type).toBe('Feature');
            expect(circle?.geometry.type).toBe('Polygon');
            // A kilometre each way, in degrees, at this latitude.
            const { width, height } = boundsOf(circle!);
            expect(width).toBeGreaterThan(0.02);
            expect(width).toBeLessThan(0.03);
            expect(height).toBeGreaterThan(0.015);
            expect(height).toBeLessThan(0.022);
        });

        it('keeps the properties of the point', async () => {
            const circle = await new TurfGisTools().buffer({
                feature: ottawa,
                distance: 1,
                unit: 'kilometers',
            });

            expect(circle?.properties).toMatchObject({ name: 'Ottawa' });
        });

        it('gives the area its own properties, not the ones of the feature', async () => {
            const circle = await new TurfGisTools().buffer({
                feature: ottawa,
                distance: 1,
                unit: 'kilometers',
            });

            expect(circle?.properties).not.toBe(ottawa.properties);
        });

        it('measures in the unit it is told', async () => {
            const tools = new TurfGisTools();
            const request = { feature: ottawa, distance: 1 } as const;

            const miles = boundsOf(
                (await tools.buffer({ ...request, unit: 'miles' }))!
            );
            const kilometers = boundsOf(
                (await tools.buffer({ ...request, unit: 'kilometers' }))!
            );

            // A mile is 1.609 kilometres.
            expect(miles.width / kilometers.width).toBeCloseTo(1.609, 1);
        });

        it('draws a wider polygon around a polygon, one that holds it', async () => {
            const tools = new TurfGisTools();
            const lot = square(0, 0, 0.1);

            const grown = await tools.buffer({
                feature: lot,
                distance: 5,
                unit: 'kilometers',
            });

            expect(grown?.geometry.type).toBe('Polygon');
            expect(boundsOf(grown!).width).toBeGreaterThan(0.18);
            expect(boundsOf(grown!).width).toBeLessThan(0.2);
            expect(tools.contains(grown!.geometry, lot.geometry)).toBe(true);
        });

        it('draws a polygon around a line', async () => {
            const road: Feature<Geometry, Record<string, unknown>> = {
                type: 'Feature',
                properties: {},
                geometry: {
                    type: 'LineString',
                    coordinates: [
                        [0, 0],
                        [0.1, 0.1],
                    ],
                },
            };

            const around = await new TurfGisTools().buffer({
                feature: road,
                distance: 3,
                unit: 'kilometers',
            });

            expect(around?.geometry.type).toBe('Polygon');
            expect(boundsOf(around!).width).toBeGreaterThan(0.1);
        });

        it('draws a smaller polygon inside a polygon, for a negative distance', async () => {
            const lot = square(0, 0, 0.1);

            const shrunk = await new TurfGisTools().buffer({
                feature: lot,
                distance: -2,
                unit: 'kilometers',
            });

            expect(boundsOf(shrunk!).width).toBeLessThan(0.1);
            expect(boundsOf(shrunk!).width).toBeGreaterThan(0.05);
        });

        it('has no area for a polygon that a negative distance takes all of', async () => {
            const area = await new TurfGisTools().buffer({
                feature: square(0, 0, 0.1),
                distance: -20,
                unit: 'kilometers',
            });

            expect(area).toBeNull();
        });

        it('has no area for a collection of geometries', async () => {
            const collection: Feature<Geometry, Record<string, unknown>> = {
                type: 'Feature',
                properties: {},
                geometry: {
                    type: 'GeometryCollection',
                    geometries: [square(0, 0, 0.1).geometry],
                },
            };

            const area = await new TurfGisTools().buffer({
                feature: collection,
                distance: 1,
                unit: 'kilometers',
            });

            expect(area).toBeNull();
        });
    });

    describe('unionPolygons()', () => {
        it('has nothing to give for nothing', () => {
            expect(new TurfGisTools().unionPolygons([])).toBeNull();
        });

        it('joins polygons that overlap into one', () => {
            const merged = new TurfGisTools().unionPolygons([
                square(0, 0),
                square(1, 1),
            ]);

            expect(merged?.geometry.type).toBe('Polygon');
        });

        it('keeps polygons that do not touch as a multipolygon', () => {
            const merged = new TurfGisTools().unionPolygons([
                square(0, 0),
                square(10, 10),
            ]);

            expect(merged?.geometry.type).toBe('MultiPolygon');
        });

        it('gives the result the properties it is told, and none of the polygons', () => {
            const first = square(0, 0);
            first.properties = { name: 'first' };

            const merged = new TurfGisTools().unionPolygons(
                [first, square(1, 1)],
                { name: 'merged' }
            );

            expect(merged?.properties).toEqual({ name: 'merged' });
        });
    });

    describe('intersectPolygons()', () => {
        it('gives the part that two polygons share', () => {
            const shared = new TurfGisTools().intersectPolygons(
                square(0, 0),
                square(1, 1)
            );

            expect(shared?.geometry.type).toBe('Polygon');
            const { width, height } = boundsOf(shared!);
            expect(width).toBeCloseTo(1);
            expect(height).toBeCloseTo(1);
        });

        it('gives nothing for polygons that do not touch', () => {
            expect(
                new TurfGisTools().intersectPolygons(
                    square(0, 0),
                    square(10, 10)
                )
            ).toBeNull();
        });

        it('gives the result the properties it is told', () => {
            const shared = new TurfGisTools().intersectPolygons(
                square(0, 0),
                square(1, 1),
                { name: 'shared' }
            );

            expect(shared?.properties).toEqual({ name: 'shared' });
        });
    });

    describe('failures', () => {
        it('are thrown by the union, not hidden in a null (null is only "no result")', () => {
            const notAPolygon = {
                type: 'Feature',
                properties: {},
                geometry: { type: 'Point', coordinates: [1, 2] },
            } as unknown as PolygonFeature;

            expect(() =>
                new TurfGisTools().unionPolygons([notAPolygon, square(0, 0)])
            ).toThrow();
        });

        it('are thrown by the intersection', () => {
            const notAPolygon = {
                type: 'Feature',
                properties: {},
                geometry: { type: 'Point', coordinates: [1, 2] },
            } as unknown as PolygonFeature;

            expect(() =>
                new TurfGisTools().intersectPolygons(notAPolygon, square(0, 0))
            ).toThrow();
        });
    });

    describe('contains()', () => {
        const container = square(0, 0, 10).geometry;

        it('says a point inside is contained, and one outside is not', () => {
            const tools = new TurfGisTools();

            expect(
                tools.contains(container, {
                    type: 'Point',
                    coordinates: [5, 5],
                })
            ).toBe(true);
            expect(
                tools.contains(container, {
                    type: 'Point',
                    coordinates: [20, 20],
                })
            ).toBe(false);
        });

        it('says a polygon inside is contained, and one that sticks out is not', () => {
            const tools = new TurfGisTools();

            expect(tools.contains(container, square(2, 2).geometry)).toBe(true);
            expect(tools.contains(container, square(9, 9).geometry)).toBe(
                false
            );
        });

        it('takes a container of several polygons', () => {
            const several: Geometry = {
                type: 'MultiPolygon',
                coordinates: [
                    square(0, 0, 10).geometry.coordinates as never,
                    square(20, 20, 10).geometry.coordinates as never,
                ],
            };
            const tools = new TurfGisTools();

            expect(
                tools.contains(several, {
                    type: 'Point',
                    coordinates: [25, 25],
                })
            ).toBe(true);
            expect(
                tools.contains(several, {
                    type: 'Point',
                    coordinates: [15, 15],
                })
            ).toBe(false);
        });

        it('does not say a geometry of a type that it cannot check is contained', () => {
            const lines: Geometry = {
                type: 'MultiLineString',
                coordinates: [
                    [
                        [1, 1],
                        [2, 2],
                    ],
                ],
            };

            expect(new TurfGisTools().contains(container, lines)).toBe(false);
        });
    });
});
