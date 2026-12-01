/** A place the service found. */
interface GeoName {
    name: string;
    latitude: number;
    longitude: number;
    /** Where it is within the province, as the service says it. */
    location?: string;
    /** The name of the province (or what the service calls the region). */
    province?: string;
}

/**
 * The service that is asked for places: where it is, how it is asked and the
 * names of the provinces its codes stand for. `GEONAMES_EN` and `GEONAMES_FR`
 * are the two of the Canadian Geographical Names Database.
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

export type { GeoName, GeoNamesService, GeoNameApiItem };
