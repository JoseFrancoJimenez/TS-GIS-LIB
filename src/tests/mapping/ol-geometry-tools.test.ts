// @vitest-environment jsdom
import type { FeatureCollection } from 'geojson';
import Feature from 'ol/Feature.js';
import Circle from 'ol/geom/Circle.js';
import GeometryCollection from 'ol/geom/GeometryCollection.js';
import MultiLineString from 'ol/geom/MultiLineString.js';
import Point from 'ol/geom/Point.js';
import Polygon from 'ol/geom/Polygon.js';
import { fromLonLat } from 'ol/proj.js';
import VectorSource from 'ol/source/Vector.js';
import { describe, expect, it } from 'vitest';
import { TurfGisTools } from '@/components/mapping';
import * as geometryTools from '@/components/mapping/openLayers/ol-geometry-tools';

/** The geometry library the functions are given: the real one, as the map has it. */
const tools = new TurfGisTools();

/** The projection of the data, so that what goes in is what comes out. */
const GEO = 'EPSG:4326';
const MAP = 'EPSG:3857';

/** A square with its lower left corner at `x`, `y`. */
const square = (x: number, y: number, size = 2): Polygon =>
    new Polygon([
        [
            [x, y],
            [x + size, y],
            [x + size, y + size],
            [x, y + size],
            [x, y],
        ],
    ]);

const types = (geometries: Array<{ type: string }>): string[] =>
    geometries.map(({ type }) => type);

describe('toGeoJson()', () => {
    it('writes a geometry as GeoJSON', () => {
        expect(geometryTools.toGeoJson(new Point([1, 2]), GEO)).toEqual({
            type: 'Point',
            coordinates: [1, 2],
        });
    });

    it('writes the coordinates of the map as longitude and latitude', () => {
        const point = new Point(fromLonLat([-75.7, 45.4]));

        const { coordinates } = geometryTools.toGeoJson(point, MAP) as {
            coordinates: number[];
        };

        expect(coordinates[0]).toBeCloseTo(-75.7, 5);
        expect(coordinates[1]).toBeCloseTo(45.4, 5);
    });

    it('writes a circle, which GeoJSON has not, as the polygon that approximates it', () => {
        const geometry = geometryTools.toGeoJson(new Circle([0, 0], 1), GEO);

        expect(geometry.type).toBe('Polygon');
    });
});

describe('geometryFromGeoJson()', () => {
    it('reads a GeoJSON geometry in the projection of the map', () => {
        const geometry = geometryTools.geometryFromGeoJson(
            { type: 'Point', coordinates: [-75.7, 45.4] },
            MAP
        ) as Point;

        const [x, y] = fromLonLat([-75.7, 45.4]);
        expect(geometry.getType()).toBe('Point');
        expect(geometry.getCoordinates()[0]).toBeCloseTo(x, 3);
        expect(geometry.getCoordinates()[1]).toBeCloseTo(y, 3);
    });
});

describe('readGeoJsonFeatures()', () => {
    it('reads a collection as features of the map, with their properties', () => {
        const collection: FeatureCollection = {
            type: 'FeatureCollection',
            features: [
                {
                    type: 'Feature',
                    properties: { name: 'Ottawa' },
                    geometry: { type: 'Point', coordinates: [-75.7, 45.4] },
                },
                {
                    type: 'Feature',
                    properties: { name: 'Toronto' },
                    geometry: { type: 'Point', coordinates: [-79.4, 43.7] },
                },
            ],
        };

        const features = geometryTools.readGeoJsonFeatures(collection, MAP);

        expect(features.map((feature) => feature.get('name'))).toEqual([
            'Ottawa',
            'Toronto',
        ]);
        const [x] = (features[0].getGeometry() as Point).getCoordinates();
        expect(x).toBeCloseTo(fromLonLat([-75.7, 45.4])[0], 3);
    });
});

describe('toPointFeatures()', () => {
    it('gives the points of a source as GeoJSON in longitude and latitude, and leaves out the rest', () => {
        const source = new VectorSource({
            features: [
                new Feature({
                    geometry: new Point(fromLonLat([-75.7, 45.4])),
                    name: 'Ottawa',
                }),
                new Feature({ geometry: square(0, 0) }),
                new Feature({ geometry: new Point(fromLonLat([-79.4, 43.7])) }),
                new Feature({ name: 'nowhere' }),
            ],
        });

        const points = geometryTools.toPointFeatures(source, MAP);

        expect(points).toHaveLength(2);
        expect(points.map(({ type }) => type)).toEqual(['Feature', 'Feature']);
        expect(points[0].geometry.coordinates[0]).toBeCloseTo(-75.7, 5);
        expect(points[0].geometry.coordinates[1]).toBeCloseTo(45.4, 5);
        expect(points[0].properties).toMatchObject({ name: 'Ottawa' });
    });

    it('has none for an empty source', () => {
        expect(geometryTools.toPointFeatures(new VectorSource(), MAP)).toEqual(
            []
        );
    });
});

describe('unionGeometries()', () => {
    it('has nothing to give for nothing', () => {
        expect(geometryTools.unionGeometries([], GEO, tools)).toBeNull();
    });

    it('gives a single polygon as it is, as a feature', () => {
        const result = geometryTools.unionGeometries(
            [square(0, 0)],
            GEO,
            tools
        );

        expect(result).toEqual({
            type: 'Feature',
            properties: null,
            geometry: geometryTools.toGeoJson(square(0, 0), GEO),
        });
    });

    it('joins polygons that overlap into one', () => {
        const result = geometryTools.unionGeometries(
            [square(0, 0), square(1, 1)],
            GEO,
            tools
        );

        expect(result?.geometry.type).toBe('Polygon');
    });

    it('keeps polygons that do not touch together, as a multipolygon', () => {
        const result = geometryTools.unionGeometries(
            [square(0, 0), square(10, 10)],
            GEO,
            tools
        );

        expect(result?.geometry.type).toBe('MultiPolygon');
    });

    it('takes a circle as a polygon of 128 sides', () => {
        const result = geometryTools.unionGeometries(
            [new Circle([0, 0], 1)],
            GEO,
            tools
        );

        const geometry = result?.geometry as {
            type: string;
            coordinates: unknown[][];
        };
        expect(geometry.type).toBe('Polygon');
        // The ring is closed: 128 sides and the first point again.
        expect(geometry.coordinates[0]).toHaveLength(129);
    });

    it('keeps what is not a polygon, with the polygons, in a collection', () => {
        const result = geometryTools.unionGeometries(
            [square(0, 0), square(1, 1), new Point([20, 20])],
            GEO,
            tools
        );

        const geometry = result?.geometry as {
            type: string;
            geometries: Array<{ type: string }>;
        };
        expect(geometry.type).toBe('GeometryCollection');
        expect(types(geometry.geometries)).toEqual(['Polygon', 'Point']);
    });

    it('flattens a collection first, so that a result can be given back', () => {
        const first = geometryTools.unionGeometries(
            [square(0, 0), new Point([20, 20])],
            GEO,
            tools
        );
        const collection = geometryTools.toGeometry(first!, GEO);

        const again = geometryTools.unionGeometries(
            [collection, square(1, 1)],
            GEO,
            tools
        );

        const geometry = again?.geometry as {
            type: string;
            geometries: Array<{ type: string }>;
        };
        // The new square overlapped the old one: one polygon, and the point.
        expect(types(geometry.geometries)).toEqual(['Polygon', 'Point']);
    });
});

describe('group()', () => {
    it('has no groups for nothing', () => {
        expect(geometryTools.group([], GEO, tools)).toEqual([]);
    });

    it('puts the polygons that touch in a group, joined, and the others in their own', () => {
        const groups = geometryTools.group(
            [square(0, 0), square(1, 1), square(10, 10)],
            GEO,
            tools
        );

        expect(groups).toHaveLength(2);
        expect(types(groups.map(({ geometry }) => geometry))).toEqual([
            'Polygon',
            'Polygon',
        ]);
    });

    it('joins polygons that are only connected through another one', () => {
        // The first and the third do not touch, but both overlap the second.
        const groups = geometryTools.group(
            [square(0, 0), square(1.5, 0), square(3, 0)],
            GEO,
            tools
        );

        expect(groups).toHaveLength(1);
        expect(groups[0].geometry.type).toBe('Polygon');
    });

    it('leaves each geometry that is not a polygon in a group of its own', () => {
        const groups = geometryTools.group(
            [square(0, 0), new Point([20, 20]), new Point([30, 30])],
            GEO,
            tools
        );

        expect(types(groups.map(({ geometry }) => geometry))).toEqual([
            'Polygon',
            'Point',
            'Point',
        ]);
    });

    it('flattens a collection first, so that a previous result can be given back', () => {
        const collection = new GeometryCollection([
            square(0, 0),
            new Point([20, 20]),
        ]);

        const groups = geometryTools.group(
            [collection, square(1, 1)],
            GEO,
            tools
        );

        expect(types(groups.map(({ geometry }) => geometry))).toEqual([
            'Polygon',
            'Point',
        ]);
    });
});

describe('toGeometry()', () => {
    it('gives a result of the union back as a geometry of the map', () => {
        const feature = geometryTools.unionGeometries(
            [square(0, 0)],
            GEO,
            tools
        )!;

        const geometry = geometryTools.toGeometry(feature, GEO);

        expect(geometry.getType()).toBe('Polygon');
        expect((geometry as Polygon).getCoordinates()).toEqual(
            square(0, 0).getCoordinates()
        );
    });
});

describe('contains()', () => {
    const container = {
        type: 'Polygon',
        coordinates: [
            [
                [0, 0],
                [10, 0],
                [10, 10],
                [0, 10],
                [0, 0],
            ],
        ],
    };

    it('says a point inside is contained, and one outside is not', () => {
        expect(
            geometryTools.contains(container, new Point([5, 5]), GEO, tools)
        ).toBe(true);
        expect(
            geometryTools.contains(container, new Point([20, 20]), GEO, tools)
        ).toBe(false);
    });

    it('says a polygon inside is contained, and one that sticks out is not', () => {
        expect(
            geometryTools.contains(container, square(2, 2), GEO, tools)
        ).toBe(true);
        expect(
            geometryTools.contains(container, square(9, 9), GEO, tools)
        ).toBe(false);
    });

    it('takes a container of several polygons', () => {
        const several = {
            type: 'MultiPolygon',
            coordinates: [
                container.coordinates,
                [
                    [
                        [20, 20],
                        [30, 20],
                        [30, 30],
                        [20, 30],
                        [20, 20],
                    ],
                ],
            ],
        };

        expect(
            geometryTools.contains(several, new Point([25, 25]), GEO, tools)
        ).toBe(true);
        expect(
            geometryTools.contains(several, new Point([15, 15]), GEO, tools)
        ).toBe(false);
    });

    it('does not say a geometry of a type it cannot check is contained', () => {
        const lines = new MultiLineString([
            [
                [1, 1],
                [2, 2],
            ],
        ]);

        expect(geometryTools.contains(container, lines, GEO, tools)).toBe(
            false
        );
    });
});
