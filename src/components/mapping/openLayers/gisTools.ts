import { union } from '@turf/union';
import { intersect } from '@turf/intersect';
import { featureCollection } from '@turf/helpers';
import booleanContains from '@turf/boolean-contains';
import type {
    Feature as GeoJSONFeature,
    FeatureCollection,
    Geometry as GeoJSONGeometry,
    Polygon as GeoJSONPolygon,
    MultiPolygon as GeoJSONMultiPolygon,
} from 'geojson';
import type { PointFeature } from '../gisTools/gisTools.ts';

import {
    Feature,
    GeoJSON,
    GeometryCollection,
    Point,
    fromCircle,
} from './olImports';
import type {
    Circle,
    Geometry,
    ProjectionLike,
    VectorSource,
} from './olImports';

const DATA_PROJECTION = 'EPSG:4326';
/** Number of sides used when approximating a Circle geometry as a polygon. */
const CIRCLE_SIDES = 128;
const geoJsonFormat = new GeoJSON();

type AreaGeometry = GeoJSONFeature;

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

/**
 * OL has no true "circle" geometry in GeoJSON terms, so approximate it as
 * a polygon before handing it to Turf.
 */
function toPolygonalGeometry(geometry: Geometry): Geometry {
    return geometry.getType() === 'Circle'
        ? fromCircle(geometry as Circle, CIRCLE_SIDES)
        : geometry;
}

/** OL geometry -> GeoJSON geometry object, in `DATA_PROJECTION`. */
function toGeoJSONGeometry(
    geometry: Geometry,
    projection: ProjectionLike
): GeoJSONGeometry {
    return geoJsonFormat.writeGeometryObject(geometry, {
        featureProjection: projection,
        dataProjection: DATA_PROJECTION,
    }) as GeoJSONGeometry;
}

/** OL geometry -> GeoJSON geometry, in `DATA_PROJECTION`. */
function toGeoJson(
    geometry: Geometry,
    projection: ProjectionLike
): GeoJSONGeometry {
    return toGeoJSONGeometry(geometry, projection);
}

/** OL polygonal geometry -> GeoJSON Polygon/MultiPolygon feature, for feeding into Turf's `union()`. */
function toGeoJSONPolygonalFeature(
    geometry: Geometry,
    projection: ProjectionLike
): GeoJSONFeature<GeoJSONPolygon | GeoJSONMultiPolygon> {
    return geoJsonFormat.writeFeatureObject(
        new Feature(toPolygonalGeometry(geometry)),
        { featureProjection: projection, dataProjection: DATA_PROJECTION }
    ) as GeoJSONFeature<GeoJSONPolygon | GeoJSONMultiPolygon>;
}

/**
 * Combine geometries into a single GeoJSON feature. Polygonal geometries
 * (Polygon, MultiPolygon, Circle) are unioned together; other geometries
 * are kept as-is. Multiple results are bundled into a GeometryCollection.
 * GeometryCollection inputs are flattened first, so a previous merge
 * result can be fed back in.
 */
function unionGeometries(
    geometries: Geometry[],
    projection: ProjectionLike
): AreaGeometry | null {
    if (geometries.length === 0) return null;

    const flat = geometries.flatMap((g) =>
        g.getType() === 'GeometryCollection'
            ? (g as GeometryCollection).getGeometries()
            : [g]
    );

    const polygonal = flat.filter((g) => POLYGONAL_TYPES.has(g.getType()));
    const rest = flat.filter((g) => !POLYGONAL_TYPES.has(g.getType()));

    let merged: GeoJSONGeometry[] = [];
    if (polygonal.length === 1) {
        merged = [
            toGeoJSONGeometry(toPolygonalGeometry(polygonal[0]), projection),
        ];
    } else if (polygonal.length > 1) {
        const features = polygonal.map((g) =>
            toGeoJSONPolygonalFeature(g, projection)
        );
        const result = union(featureCollection(features));
        merged = result ? [result.geometry] : features.map((f) => f.geometry);
    }

    const parts = [
        ...merged,
        ...rest.map((g) => toGeoJSONGeometry(g, projection)),
    ];

    if (parts.length === 0) return null;
    if (parts.length === 1) {
        return { type: 'Feature', properties: null, geometry: parts[0] };
    }
    return {
        type: 'Feature',
        properties: null,
        geometry: { type: 'GeometryCollection', geometries: parts },
    };
}

/**
 * Partitions polygonal features into connected-component clusters: any two
 * features whose polygonal intersection is non-empty end up in the same
 * cluster, transitively. Returns clusters as lists of indices into `features`.
 */
function clusterByIntersection(
    features: Array<GeoJSONFeature<GeoJSONPolygon | GeoJSONMultiPolygon>>
): number[][] {
    const parent = features.map((_, index) => index);

    function find(index: number): number {
        while (parent[index] !== index) {
            parent[index] = parent[parent[index]];
            index = parent[index];
        }
        return index;
    }

    for (let i = 0; i < features.length; i++) {
        for (let j = i + 1; j < features.length; j++) {
            if (intersect(featureCollection([features[i], features[j]]))) {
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
}

/**
 * Groups geometries into clusters of touching/overlapping polygons, unioning
 * each cluster into a single area. Polygons that don't intersect any other
 * end up in their own group. Non-polygonal geometries are never merged with
 * one another and each stays in its own group. GeometryCollection inputs are
 * flattened first, so a previous `group()` result can be fed back in.
 */
function group(
    geometries: Geometry[],
    projection: ProjectionLike
): AreaGeometry[] {
    if (geometries.length === 0) return [];

    const flat = geometries.flatMap((g) =>
        g.getType() === 'GeometryCollection'
            ? (g as GeometryCollection).getGeometries()
            : [g]
    );

    const polygonal = flat.filter((g) => POLYGONAL_TYPES.has(g.getType()));
    const rest = flat.filter((g) => !POLYGONAL_TYPES.has(g.getType()));

    const features = polygonal.map((g) =>
        toGeoJSONPolygonalFeature(g, projection)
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
}

/** Convert a GeoJSON feature (as produced by `unionGeometries`) back into an OpenLayers geometry. */
function toGeometry(
    feature: AreaGeometry,
    projection: ProjectionLike
): Geometry {
    return geoJsonFormat.readGeometry(feature.geometry, {
        featureProjection: projection,
        dataProjection: DATA_PROJECTION,
    })!;
}

/** GeoJSON geometry (in `DATA_PROJECTION`) -> OL geometry in the map projection. */
function geometryFromGeoJson(
    geoJson: object,
    projection: ProjectionLike
): Geometry {
    return geoJsonFormat.readGeometry(geoJson, {
        dataProjection: DATA_PROJECTION,
        featureProjection: projection,
    })!;
}

/**
 * Reads a GeoJSON feature collection in EPSG:4326 as OpenLayers features in
 * the map projection.
 */
function readGeoJsonFeatures(
    collection: FeatureCollection,
    projection: ProjectionLike
): Array<Feature<Geometry>> {
    return geoJsonFormat.readFeatures(collection, {
        dataProjection: DATA_PROJECTION,
        featureProjection: projection,
    });
}

/**
 * Converts point features from an OpenLayers vector source to GeoJSON features
 * in EPSG:4326. Non-point features are omitted.
 */
function toPointFeatures(
    source: VectorSource,
    projection: ProjectionLike
): PointFeature[] {
    return source.getFeatures().flatMap((feature): PointFeature[] => {
        if (!(feature.getGeometry() instanceof Point)) {
            return [];
        }

        return [
            geoJsonFormat.writeFeatureObject(feature, {
                dataProjection: DATA_PROJECTION,
                featureProjection: projection,
            }) as PointFeature,
        ];
    });
}

/**
 * Is `geometry` fully contained within `container`?
 * booleanContains accepts MultiPolygon as the container since Turf 7.
 */
function contains(
    container: object,
    geometry: Geometry,
    projection: ProjectionLike
): boolean {
    const geoJson = toGeoJson(geometry, projection) as { type: string };
    if (!CONTAINABLE.has(geoJson.type)) return false;
    return booleanContains(
        container as GeoJSONGeometry,
        geoJson as unknown as GeoJSONGeometry
    );
}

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
