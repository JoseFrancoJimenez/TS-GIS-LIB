/**
 * Types booleanContains accepts as the contained geometry for both Polygon
 * and MultiPolygon containers. MultiLineString works only with a MultiPolygon
 * container, so it is excluded to keep behaviour consistent.
 */
const CONTAINABLE_TYPES = new Set([
    'Point',
    'MultiPoint',
    'LineString',
    'Polygon',
    'MultiPolygon',
]);

export { CONTAINABLE_TYPES };
