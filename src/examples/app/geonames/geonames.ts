import { GEONAMES_EN } from './geonames.constants';
import type {
    GeoNameApiItem,
    GeoNamesPlace,
    GeoNamesService,
} from './geonames.types';
import type { TypeaheadSource } from '@/ui/combobox';

/** The URL that asks the service for the names that start with `query`. */
const searchUrl = (service: GeoNamesService, query: string): string =>
    `${service.baseUrl}?q=${encodeURIComponent(query + '*')}` +
    `&category=${service.category}` +
    `&num=${service.limit}` +
    `&sort-field=${service.sortField}`;

/** The place the page works with, from the one the service answers with. */
const toPlace = (
    service: GeoNamesService,
    item: GeoNameApiItem
): GeoNamesPlace => {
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
 * The source of a `LocationSearch` that looks places up in a service. The
 * request gets the `signal` of the search, so it can be cancelled, and it fails
 * if the service does not answer well.
 */
const createGeoNamesSource =
    (service: GeoNamesService = GEONAMES_EN): TypeaheadSource<GeoNamesPlace> =>
    async (query, signal) => {
        const response = await fetch(searchUrl(service, query), { signal });
        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const data = (await response.json()) as { items?: GeoNameApiItem[] };
        return (data.items ?? []).map((item) => toPlace(service, item));
    };

/** What the list and the field show of a place: its name, where it is and its province. */
const formatPlace = (place: GeoNamesPlace): string =>
    place.name +
    (place.location ? ` - ${place.location}` : '') +
    (place.province ? ` (${place.province})` : '');

export { createGeoNamesSource, formatPlace };
