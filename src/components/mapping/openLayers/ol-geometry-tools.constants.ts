/** The projection GeoJSON is in: longitude and latitude. */
const DATA_PROJECTION = 'EPSG:4326';

/** Number of sides used when approximating a Circle geometry as a polygon. */
const CIRCLE_SIDES = 128;

/**
 * Geometry types that can be unioned as polygons — Circle is approximated as
 * one first.
 */
const POLYGONAL_TYPES = new Set(['Polygon', 'MultiPolygon', 'Circle']);

export { DATA_PROJECTION, CIRCLE_SIDES, POLYGONAL_TYPES };
