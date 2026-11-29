import { GEONAMES_EN } from './geonames.constants';
import type { GeoName, GeoNamesService } from './geonames.types';
import type { TypeaheadSource } from '@/ui/typeahead';

/** A place as the service answers with it (only what is read of it). */
interface GeoNameApiItem {
    name: string;
    latitude: number;
    longitude: number;
    location?: string | null;
    province?: { code?: string };
}

/** The URL that asks the service for the names that start with `query`. */
const searchUrl = (service: GeoNamesService, query: string): string =>
    `${service.baseUrl}?q=${encodeURIComponent(query + '*')}` +
    `&category=${service.category}` +
    `&num=${service.limit}` +
    `&sort-field=${service.sortField}`;

/** The place the page works with, from the one the service answers with. */
const toGeoName = (service: GeoNamesService, item: GeoNameApiItem): GeoName => {
    const code = item.province?.code;

    return {
        name: item.name,
        latitude: item.latitude,
        longitude: item.longitude,
        location: item.location ?? undefined,
        province: code ? (service.provinces[code] ?? code) : undefined,
    };
};

/**
 * The source of a typeahead that looks places up in a geographical names
 * service. It always returns a promise; the request is given the `signal` of
 * the search, so the typeahead can cancel it, and it fails when the service
 * does not answer well, so the typeahead says the search failed.
 */
const createGeoNamesSource =
    (service: GeoNamesService = GEONAMES_EN): TypeaheadSource<GeoName> =>
    async (query, signal) => {
        const response = await fetch(searchUrl(service, query), { signal });
        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const data = (await response.json()) as { items?: GeoNameApiItem[] };
        return (data.items ?? []).map((item) => toGeoName(service, item));
    };

/** What the list and the field show of a place: its name, where it is and its province. */
const formatGeoName = (place: GeoName): string =>
    place.name +
    (place.location ? ` - ${place.location}` : '') +
    (place.province ? ` (${place.province})` : '');

export { createGeoNamesSource, formatGeoName };
