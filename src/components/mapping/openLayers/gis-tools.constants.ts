/** The projection GeoJSON is in: longitude and latitude. */
const DATA_PROJECTION = 'EPSG:4326';

/** Number of sides used when approximating a Circle geometry as a polygon. */
const CIRCLE_SIDES = 128;

/**
 * Geometry types Turf's `union()` can actually merge — Circle is
 * approximated as one first.
 */
const POLYGONAL_TYPES = new Set(['Polygon', 'MultiPolygon', 'Circle']);

/**
 * Types booleanContains accepts as the contained geometry for both Polygon
 * and MultiPolygon containers. MultiLineString works only with a MultiPolygon
 * container, so it is excluded to keep behaviour consistent.
 */
const CONTAINABLE = new Set([
    'Point',
    'MultiPoint',
    'LineString',
    'Polygon',
    'MultiPolygon',
]);

export { DATA_PROJECTION, CIRCLE_SIDES, POLYGONAL_TYPES, CONTAINABLE };
