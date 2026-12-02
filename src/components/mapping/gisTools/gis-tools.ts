import { booleanContains } from '@turf/boolean-contains';
import { featureCollection } from '@turf/helpers';
import { intersect } from '@turf/intersect';
import { union } from '@turf/union';
import type { Feature, Geometry } from 'geojson';
import { CONTAINABLE_TYPES } from './gis-tools.constants';
import type {
    BufferRequest,
    FeatureProperties,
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
 * Geometry operations in GeoJSON (buffer, union, intersection, containment),
 * made with Turf. It is the only code that imports Turf.
 *
 * `null` means "no result" (two polygons that do not touch have no
 * intersection). A failure of Turf is thrown, not hidden in a `null`.
 */
class GisTools {
    /**
     * The area around a lon/lat feature (a point, a line or a polygon), as far
     * from it as `distance` in the `unit`. A negative distance shrinks a polygon.
     * `null` if there is no such area (a polygon shrunk to nothing, a geometry
     * collection). The result gets a copy of the feature's properties.
     *
     * It is `async` because `@turf/buffer` is loaded with `import()`, the first
     * time it is needed: it brings `@turf/jsts`, about 270 KB that cannot be
     * trimmed, which a normal `import` would put in the main bundle of every page
     * that uses the map. The other operations are small and are always loaded.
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

    /** Dissolves polygon features into one merged surface. `null` if there is none. */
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

    /** The geometric intersection between two polygon features, or `null` if they do not share any area. */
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

    /** Is `geometry` fully inside `container`? Not if its type cannot be checked. */
    contains(container: Geometry, geometry: Geometry): boolean {
        return (
            CONTAINABLE_TYPES.has(geometry.type) &&
            booleanContains(container, geometry)
        );
    }
}

export { GisTools };
