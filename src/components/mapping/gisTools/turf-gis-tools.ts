import { booleanContains } from '@turf/boolean-contains';
import { featureCollection } from '@turf/helpers';
import { intersect } from '@turf/intersect';
import { union } from '@turf/union';
import type { Feature, Geometry } from 'geojson';
import { CONTAINABLE_TYPES } from './turf-gis-tools.constants';
import type {
    BufferRequest,
    FeatureProperties,
    GisTools,
    PolygonFeature,
    PolygonGeometry,
} from './gis-tools.types';

const isPolygonGeometry = (
    geometry: Geometry | null | undefined
): geometry is PolygonGeometry =>
    geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon';

const toPolygonFeature = (
    feature: Feature<Geometry, FeatureProperties> | null | undefined
): PolygonFeature | null => {
    if (!feature || !isPolygonGeometry(feature.geometry)) {
        return null;
    }

    return {
        type: 'Feature',
        id: feature.id,
        properties: feature.properties ?? {},
        geometry: feature.geometry,
    };
};

/**
 * The `GisTools` made with Turf: the only code that imports it. The operations
 * are the ones of the interface, and a failure of Turf is thrown, not hidden in
 * a `null`: `null` is only "no result".
 */
class TurfGisTools implements GisTools {
    /**
     * Uses Turf buffer to generate the area around a feature: a circle-like
     * polygon for a point, a wider shape for a line or a polygon. Turf gives the
     * area the properties it is given, so the feature goes in with a copy of them
     * and the result does not share them with the request.
     *
     * `@turf/buffer` is imported here, when it is needed, and not at the top of
     * the file, on purpose. It depends on `@turf/jsts`, a single minified file of
     * about 270 KB that a bundler cannot trim (all of it comes in if any of it
     * does), and nothing else that is used from Turf is near that size: union and
     * intersection (`polyclip-ts`) are small and are trimmed to what is called. A
     * normal `import` would put JSTS in the main bundle of every page that uses
     * the map; with `import()` the bundler makes a file of its own, which is
     * downloaded the first time something is buffered, and a page that never does
     * it never gets it. That is why this is the one `async` operation.
     */
    async buffer(request: BufferRequest): Promise<PolygonFeature | null> {
        const { buffer } = await import('@turf/buffer');
        const buffered = buffer(
            {
                ...request.feature,
                properties: { ...request.feature.properties },
            },
            request.distance,
            { units: request.unit }
        ) as Feature<Geometry, FeatureProperties> | null | undefined;

        return toPolygonFeature(buffered);
    }

    /** Unions a polygon collection into one dissolved surface. */
    unionPolygons(
        features: PolygonFeature[],
        properties: FeatureProperties = {}
    ): PolygonFeature | null {
        if (features.length === 0) {
            return null;
        }

        const collection = featureCollection(features);
        const merged = union(collection, {
            properties,
        }) as Feature<Geometry, FeatureProperties> | null;

        return toPolygonFeature(merged);
    }

    /** Uses Turf intersect to compute intersection geometry for two polygon surfaces. */
    intersectPolygons(
        first: PolygonFeature,
        second: PolygonFeature,
        properties: FeatureProperties = {}
    ): PolygonFeature | null {
        const collection = featureCollection([first, second]);
        const intersection = intersect(collection, {
            properties,
        }) as Feature<Geometry, FeatureProperties> | null;

        return toPolygonFeature(intersection);
    }

    /** Uses Turf booleanContains, which accepts a MultiPolygon as the container since Turf 7. */
    contains(container: Geometry, geometry: Geometry): boolean {
        return (
            CONTAINABLE_TYPES.has(geometry.type) &&
            booleanContains(container, geometry)
        );
    }
}

export { TurfGisTools };
