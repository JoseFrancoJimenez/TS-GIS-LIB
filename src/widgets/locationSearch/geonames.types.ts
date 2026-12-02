/**
 * A place that the search finds: a name for the list and a position for the map,
 * which is all the widget needs. The places of a page can have more fields (a
 * province, say) and show them with `itemLabel` or `renderItem`.
 */
interface GeoName {
    name: string;
    latitude: number;
    longitude: number;
}

export type { GeoName };
