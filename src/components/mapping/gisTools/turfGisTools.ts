import buffer from '@turf/buffer';
import { featureCollection, point } from '@turf/helpers';
import intersect from '@turf/intersect';
import union from '@turf/union';
import type { Feature, Geometry } from 'geojson';
import type {
    BufferPointRequest,
    FeatureProperties,
    GisTools,
    PolygonFeature,
    PolygonGeometry,
} from './gisTools.ts';

function isPolygonGeometry(
    geometry: Geometry | null | undefined
): geometry is PolygonGeometry {
    return geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon';
}

function toPolygonFeature(
    feature: Feature<Geometry, FeatureProperties> | null | undefined
): PolygonFeature | null {
    if (!feature || !isPolygonGeometry(feature.geometry)) {
        return null;
    }

    return {
        type: 'Feature',
        id: feature.id,
        properties: feature.properties ?? {},
        geometry: feature.geometry,
    };
}

class TurfGisTools implements GisTools {
    /** Turf-backed GisTools implementation used by the coverage circles analysis. */
    /** Uses Turf buffer to generate a circle-like polygon from a point feature. */
    bufferPoint(request: BufferPointRequest): PolygonFeature | null {
        const turfPoint = point(request.feature.geometry.coordinates, {
            ...(request.feature.properties ?? {}),
        });
        const buffered = buffer(turfPoint, request.distance, {
            units: request.unit,
        }) as Feature<Geometry, FeatureProperties> | null;

        return toPolygonFeature(buffered);
    }

    /** Unions a polygon collection into one dissolved surface when Turf succeeds. */
    unionPolygons(
        features: PolygonFeature[],
        properties: FeatureProperties = {}
    ): PolygonFeature | null {
        if (features.length === 0) {
            return null;
        }

        try {
            const collection = featureCollection(features);
            const merged = union(collection, {
                properties,
            }) as Feature<Geometry, FeatureProperties> | null;

            return toPolygonFeature(merged);
        } catch {
            return null;
        }
    }

    /** Uses Turf intersect to compute intersection geometry for two polygon surfaces. */
    intersectPolygons(
        first: PolygonFeature,
        second: PolygonFeature,
        properties: FeatureProperties = {}
    ): PolygonFeature | null {
        try {
            const collection = featureCollection([first, second]);
            const intersection = intersect(collection, {
                properties,
            }) as Feature<Geometry, FeatureProperties> | null;

            return toPolygonFeature(intersection);
        } catch {
            return null;
        }
    }
}

export { TurfGisTools };
