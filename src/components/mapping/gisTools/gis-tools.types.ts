import type { Feature, Geometry, MultiPolygon, Point, Polygon } from 'geojson';

type FeatureProperties = Record<string, unknown>;

type PointFeature = Feature<Point, FeatureProperties>;
type PolygonGeometry = Polygon | MultiPolygon;
type PolygonFeature = Feature<PolygonGeometry, FeatureProperties>;

type BufferRequest = {
    /** What the area is made around: a point, a line or a polygon, in lon/lat. */
    feature: Feature<Geometry, FeatureProperties>;
    distance: number;
    unit: 'meters' | 'kilometers' | 'feet' | 'miles' | 'nauticalmiles';
};

export type {
    BufferRequest,
    FeatureProperties,
    PointFeature,
    PolygonFeature,
    PolygonGeometry,
};
