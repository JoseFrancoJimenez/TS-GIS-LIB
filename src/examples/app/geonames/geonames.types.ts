import type { GeoName } from '@/widgets/locationSearch';

/** A place of the Canadian service: where it is, and in what province. */
interface GeoNamesPlace extends GeoName {
    /** Where it is within the province. */
    location?: string;
    /** The name of the province (or of the region). */
    province?: string;
}

/**
 * The service that is asked for places. `GEONAMES_EN` and `GEONAMES_FR` are the
 * two of the Canadian Geographical Names Database.
 */
interface GeoNamesService {
    /** The URL of the search, without the query string. */
    baseUrl: string;
    /** The name of each province, by the code the service answers with. */
    provinces: Readonly<Record<string, string>>;
    /** The `category` the names are filtered by. */
    category: string;
    /** The most names the service answers with. */
    limit: number;
    /** The field the names are sorted by. */
    sortField: string;
}

/** A place as the service answers with it (only what is read of it). */
interface GeoNameApiItem {
    name: string;
    latitude: number;
    longitude: number;
    location?: string | null;
    province?: { code?: string };
}

export type { GeoNamesPlace, GeoNamesService, GeoNameApiItem };
