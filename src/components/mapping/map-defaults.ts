import type { MapConfig } from './map.types';

/** Shared default home view settings for map consumers. */
const PROJECTION = 'EPSG:3857';
const HOME_CENTER = [-106.3468, 56.1304];
const HOME_ZOOM = 4;
const CANADA_EXTENT: [number, number, number, number] = [
    -141.0, 41.7, -52.0, 84.0,
];

/** The name of the zoom slider for assistive technology, unless the app gives another. */
const ZOOM_SLIDER_LABEL = 'Map zoom control';

const DEFAULT_MAP_CONFIG: MapConfig = {
    projection: PROJECTION,
    center: HOME_CENTER as [number, number],
    zoom: HOME_ZOOM,
};

export {
    PROJECTION,
    CANADA_EXTENT,
    DEFAULT_MAP_CONFIG,
    HOME_CENTER,
    HOME_ZOOM,
    ZOOM_SLIDER_LABEL,
};
