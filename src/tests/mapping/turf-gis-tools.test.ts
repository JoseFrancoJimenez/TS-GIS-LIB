// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { getGisTools } from '@/components/mapping';
import type { PointFeature, PolygonFeature } from '@/components/mapping';
import { TurfGisTools } from '@/components/mapping/gisTools/turf-gis-tools';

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
    describe('bufferPoint()', () => {
        it('draws a polygon around a point, at the distance it is given', () => {
            const tools = new TurfGisTools();

            const circle = tools.bufferPoint({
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

        it('keeps the properties of the point', () => {
            const circle = new TurfGisTools().bufferPoint({
                feature: ottawa,
                distance: 1,
                unit: 'kilometers',
            });

            expect(circle?.properties).toMatchObject({ name: 'Ottawa' });
        });

        it('measures in the unit it is told', () => {
            const tools = new TurfGisTools();
            const request = { feature: ottawa, distance: 1 } as const;

            const miles = boundsOf(
                tools.bufferPoint({ ...request, unit: 'miles' })!
            );
            const kilometers = boundsOf(
                tools.bufferPoint({ ...request, unit: 'kilometers' })!
            );

            // A mile is 1.609 kilometres.
            expect(miles.width / kilometers.width).toBeCloseTo(1.609, 1);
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
});

describe('getGisTools()', () => {
    it('gives the Turf tools, the same ones to everyone, even to those who ask together', async () => {
        const [first, second] = await Promise.all([
            getGisTools(),
            getGisTools(),
        ]);
        const third = await getGisTools();

        expect(first).toBeInstanceOf(TurfGisTools);
        expect(second).toBe(first);
        expect(third).toBe(first);
    });
});
