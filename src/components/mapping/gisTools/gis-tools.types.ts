import type { Feature, Geometry, MultiPolygon, Point, Polygon } from 'geojson';

type FeatureProperties = Record<string, unknown>;

type PointFeature = Feature<Point, FeatureProperties>;
type PolygonGeometry = Polygon | MultiPolygon;
type PolygonFeature = Feature<PolygonGeometry, FeatureProperties>;

/** What a distance can be measured in. */
type BufferUnit = 'meters' | 'kilometers' | 'feet' | 'miles' | 'nauticalmiles';

type BufferPointRequest = {
    feature: PointFeature;
    distance: number;
    unit: BufferUnit;
};

/**
 * The GIS adapter: what the tools of the map and the analysis code ask of a
 * geometry library, in GeoJSON, without saying which library it is. It is to GIS
 * what `LibMap` is to the map engine: whoever uses it knows nothing of Turf, and
 * `TurfGisTools` is the only code that does.
 *
 * `null` means there is no result (two polygons that do not touch have no
 * intersection, say). A failure of the library is an error, and it is thrown.
 * Everything is synchronous but `bufferPoint`, for a reason that is not the
 * operation: see there.
 */
interface GisTools {
    /**
     * Builds a buffered polygon from a lon/lat point using the configured
     * distance unit.
     *
     * It is the only operation that is asynchronous, because of the size of what
     * does it: buffering needs a library (JSTS, about 270 KB minified, in a single
     * file that a bundler cannot trim) that nothing else here comes near. It is
     * loaded the first time a point is buffered, so that a page that never does it
     * never downloads it. The other operations are small and are always there.
     */
    bufferPoint(request: BufferPointRequest): Promise<PolygonFeature | null>;
    /** Dissolves multiple polygon features into a merged surface. `null` if there is none. */
    unionPolygons(
        features: PolygonFeature[],
        properties?: FeatureProperties
    ): PolygonFeature | null;
    /** Returns the geometric intersection between two polygon features, or `null` if they do not share any area. */
    intersectPolygons(
        first: PolygonFeature,
        second: PolygonFeature,
        properties?: FeatureProperties
    ): PolygonFeature | null;
    /**
     * Is `geometry` fully inside `container`? A geometry of a type that the
     * library cannot check against the container is not.
     */
    contains(container: Geometry, geometry: Geometry): boolean;
}

export type {
    BufferPointRequest,
    BufferUnit,
    FeatureProperties,
    GisTools,
    PointFeature,
    PolygonFeature,
    PolygonGeometry,
};
