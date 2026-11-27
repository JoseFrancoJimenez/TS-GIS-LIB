import type { Feature, MultiPolygon, Point, Polygon } from 'geojson';

type FeatureProperties = Record<string, unknown>;

type PointFeature = Feature<Point, FeatureProperties>;
type PolygonGeometry = Polygon | MultiPolygon;
type PolygonFeature = Feature<PolygonGeometry, FeatureProperties>;

type BufferPointRequest = {
    feature: PointFeature;
    distance: number;
    unit: 'meters' | 'kilometers' | 'feet' | 'miles' | 'nauticalmiles';
};

interface GisTools {
    /** GIS abstraction boundary used by coverage circles and other analysis code. */
    /** Builds a buffered polygon from a lon/lat point using the configured distance unit. */
    bufferPoint(request: BufferPointRequest): PolygonFeature | null;
    /** Dissolves multiple polygon features into a merged surface when union succeeds. */
    unionPolygons(
        features: PolygonFeature[],
        properties?: FeatureProperties
    ): PolygonFeature | null;
    /** Returns the geometric intersection between two polygon features when one exists. */
    intersectPolygons(
        first: PolygonFeature,
        second: PolygonFeature,
        properties?: FeatureProperties
    ): PolygonFeature | null;
}

export type {
    BufferPointRequest,
    FeatureProperties,
    GisTools,
    PointFeature,
    PolygonFeature,
    PolygonGeometry,
};
