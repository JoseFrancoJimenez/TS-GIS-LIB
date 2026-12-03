import type { FeatureCollection, Geometry as GeoJSONGeometry } from 'geojson';
import * as gisTools from '../../gisTools/gis-tools';
import type {
    PointFeature,
    PolygonFeature,
} from '../../gisTools/gis-tools.types';

import {
    Feature,
    GeoJSON,
    GeometryCollection,
    Point,
    fromCircle,
} from '../ol-imports';
import type {
    Circle,
    Geometry,
    ProjectionLike,
    VectorSource,
} from '../ol-imports';
import {
    CIRCLE_SIDES,
    DATA_PROJECTION,
    POLYGONAL_TYPES,
} from './ol-geometry-tools.constants';
import type { AreaGeometry } from './ol-geometry-tools.types';

const geoJsonFormat = new GeoJSON();

/**
 * What the GeoJSON format needs to go between the data (lon/lat) and the map.
 *
 * @param projection - The projection of the map.
 * @returns The two projections the format takes.
 */
const projections = (projection: ProjectionLike) => ({
    featureProjection: projection,
    dataProjection: DATA_PROJECTION,
});

/**
 * OL has no true "circle" geometry in GeoJSON terms, so approximate it as
 * a polygon before handing it to the GIS tools.
 *
 * @param geometry - The geometry.
 * @returns The geometry, or the polygon that approximates it if it is a circle.
 */
const toPolygonalGeometry = (geometry: Geometry): Geometry =>
    geometry.getType() === 'Circle'
        ? fromCircle(geometry as Circle, CIRCLE_SIDES)
        : geometry;

/**
 * OL geometry -> GeoJSON geometry object, in `DATA_PROJECTION`. A Circle, which GeoJSON has not, goes as the polygon that approximates it.
 *
 * @param geometry - The geometry.
 * @param projection - The projection of the map.
 * @returns The GeoJSON geometry.
 */
const toGeoJson = (
    geometry: Geometry,
    projection: ProjectionLike
): GeoJSONGeometry =>
    geoJsonFormat.writeGeometryObject(
        toPolygonalGeometry(geometry),
        projections(projection)
    ) as GeoJSONGeometry;

/**
 * OL polygonal geometry -> GeoJSON Polygon/MultiPolygon feature, for the union and the intersection of the GIS tools.
 *
 * @param geometry - The geometry.
 * @param projection - The projection of the map.
 * @returns The GeoJSON feature, with `properties` set.
 */
const toGeoJsonPolygonalFeature = (
    geometry: Geometry,
    projection: ProjectionLike
): PolygonFeature => {
    const feature = geoJsonFormat.writeFeatureObject(
        new Feature(toPolygonalGeometry(geometry)),
        projections(projection)
    ) as PolygonFeature;

    // A feature with no properties is written with `null`.
    return { ...feature, properties: feature.properties ?? {} };
};

/**
 * The geometries with the GeometryCollections flattened (so a previous merge
 * result can be fed back in), split into the ones that can be unioned and the rest.
 *
 * @param geometries - The geometries.
 * @returns The polygonal ones, and the others.
 */
const splitPolygonal = (
    geometries: Geometry[]
): { polygonal: Geometry[]; rest: Geometry[] } => {
    const flat = geometries.flatMap((g) =>
        g.getType() === 'GeometryCollection'
            ? (g as GeometryCollection).getGeometries()
            : [g]
    );

    return {
        polygonal: flat.filter((g) => POLYGONAL_TYPES.has(g.getType())),
        rest: flat.filter((g) => !POLYGONAL_TYPES.has(g.getType())),
    };
};

/**
 * Combine geometries into a single GeoJSON feature. Polygonal geometries
 * (Polygon, MultiPolygon, Circle) are unioned together; other geometries
 * are kept as-is. Multiple results are bundled into a GeometryCollection.
 * GeometryCollection inputs are flattened first, so a previous merge
 * result can be fed back in.
 *
 * @param geometries - The geometries.
 * @param projection - The projection of the map.
 * @returns The feature, or `null` if there are no geometries.
 */
const unionGeometries = (
    geometries: Geometry[],
    projection: ProjectionLike
): AreaGeometry | null => {
    if (geometries.length === 0) return null;

    const { polygonal, rest } = splitPolygonal(geometries);

    let merged: GeoJSONGeometry[] = [];
    if (polygonal.length === 1) {
        merged = [toGeoJson(polygonal[0], projection)];
    } else if (polygonal.length > 1) {
        const features = polygonal.map((g) =>
            toGeoJsonPolygonalFeature(g, projection)
        );
        const result = gisTools.unionPolygons(features);
        merged = result ? [result.geometry] : features.map((f) => f.geometry);
    }

    const parts = [...merged, ...rest.map((g) => toGeoJson(g, projection))];

    if (parts.length === 0) return null;
    if (parts.length === 1) {
        return { type: 'Feature', properties: null, geometry: parts[0] };
    }
    return {
        type: 'Feature',
        properties: null,
        geometry: { type: 'GeometryCollection', geometries: parts },
    };
};

/**
 * Partitions polygonal features into connected-component clusters: any two
 * features whose polygonal intersection is non-empty end up in the same
 * cluster, transitively.
 *
 * @param features - The polygonal features.
 * @returns The clusters, as lists of indices into `features`.
 */
const clusterByIntersection = (features: PolygonFeature[]): number[][] => {
    const parent = features.map((_, index) => index);

    const find = (index: number): number => {
        while (parent[index] !== index) {
            parent[index] = parent[parent[index]];
            index = parent[index];
        }
        return index;
    };

    for (let i = 0; i < features.length; i++) {
        for (let j = i + 1; j < features.length; j++) {
            if (gisTools.intersectPolygons(features[i], features[j])) {
                const rootI = find(i);
                const rootJ = find(j);
                if (rootI !== rootJ) parent[rootI] = rootJ;
            }
        }
    }

    const clusters = new Map<number, number[]>();
    for (let index = 0; index < features.length; index++) {
        const root = find(index);
        const cluster = clusters.get(root) ?? [];
        cluster.push(index);
        clusters.set(root, cluster);
    }

    return [...clusters.values()];
};

/**
 * Groups geometries into clusters of touching/overlapping polygons, unioning
 * each cluster into a single area. Polygons that don't intersect any other
 * end up in their own group. Non-polygonal geometries are never merged with
 * one another and each stays in its own group. GeometryCollection inputs are
 * flattened first, so a previous `group()` result can be fed back in.
 *
 * @param geometries - The geometries.
 * @param projection - The projection of the map.
 * @returns One area for each group.
 */
const group = (
    geometries: Geometry[],
    projection: ProjectionLike
): AreaGeometry[] => {
    if (geometries.length === 0) return [];

    const { polygonal, rest } = splitPolygonal(geometries);

    const features = polygonal.map((g) =>
        toGeoJsonPolygonalFeature(g, projection)
    );
    const clusters = clusterByIntersection(features);

    const groups = clusters
        .map((indices) =>
            unionGeometries(
                indices.map((i) => polygonal[i]),
                projection
            )
        )
        .filter((g): g is AreaGeometry => !!g);

    for (const geometry of rest) {
        const single = unionGeometries([geometry], projection);
        if (single) groups.push(single);
    }

    return groups;
};

/**
 * GeoJSON geometry (in `DATA_PROJECTION`) -> OL geometry in the map projection.
 *
 * @param geoJson - The GeoJSON geometry.
 * @param projection - The projection of the map.
 * @returns The OpenLayers geometry.
 */
const geometryFromGeoJson = (
    geoJson: object,
    projection: ProjectionLike
): Geometry => geoJsonFormat.readGeometry(geoJson, projections(projection))!;

/**
 * Convert a GeoJSON feature (as produced by `unionGeometries`) back into an OpenLayers geometry.
 *
 * @param feature - The feature.
 * @param projection - The projection of the map.
 * @returns The OpenLayers geometry.
 */
const toGeometry = (
    feature: AreaGeometry,
    projection: ProjectionLike
): Geometry => geometryFromGeoJson(feature.geometry, projection);

/**
 * Reads a GeoJSON feature collection in EPSG:4326 as OpenLayers features in
 * the map projection.
 *
 * @param collection - The GeoJSON feature collection.
 * @param projection - The projection of the map.
 * @returns The OpenLayers features.
 */
const readGeoJsonFeatures = (
    collection: FeatureCollection,
    projection: ProjectionLike
): Array<Feature<Geometry>> =>
    geoJsonFormat.readFeatures(collection, projections(projection));

/**
 * Converts point features from an OpenLayers vector source to GeoJSON features
 * in EPSG:4326. Non-point features are omitted.
 *
 * @param source - The source of the features.
 * @param projection - The projection of the map.
 * @returns The GeoJSON point features.
 */
const toPointFeatures = (
    source: VectorSource,
    projection: ProjectionLike
): PointFeature[] =>
    source.getFeatures().flatMap((feature): PointFeature[] => {
        if (!(feature.getGeometry() instanceof Point)) {
            return [];
        }

        return [
            geoJsonFormat.writeFeatureObject(
                feature,
                projections(projection)
            ) as PointFeature,
        ];
    });

/**
 * Whether a geometry is fully contained within a GeoJSON geometry.
 *
 * @param container - The GeoJSON geometry that may hold it.
 * @param geometry - The OpenLayers geometry that may be inside.
 * @param projection - The projection of the map.
 * @returns `true` if it is inside.
 */
const contains = (
    container: object,
    geometry: Geometry,
    projection: ProjectionLike
): boolean =>
    gisTools.contains(
        container as GeoJSONGeometry,
        toGeoJson(geometry, projection)
    );

export {
    unionGeometries,
    group,
    toGeometry,
    toGeoJson,
    geometryFromGeoJson,
    readGeoJsonFeatures,
    toPointFeatures,
    contains,
};
