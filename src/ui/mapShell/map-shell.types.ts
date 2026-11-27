import type { ElemsRecord } from '@/components';

/**
 * Supported overlay anchor positions inside the map component.
 */
const MAP_POSITIONS = [
    'manual', // Free-positioned content managed by the caller.
    'topLeft', // Content anchored to the top-left corner.
    'topRight', // Content anchored to the top-right corner.
    'bottomLeft', // Content anchored to the bottom-left corner.
    'bottomRight', // Content anchored to the bottom-right corner.
] as const;

type MapPosition = typeof MAP_POSITIONS[number];

/**
 * DOM elements managed by the MapUIShell component.
 * Elements are discovered by their `data-elem` attributes and cached for efficient access.
 */
interface MapUIShellElements extends ElemsRecord {
    map: HTMLElement;
    topLeft: HTMLElement;
    topRight: HTMLElement;
    bottomLeft: HTMLElement;
    bottomRight: HTMLElement;
    manual: HTMLElement;
}

export { MAP_POSITIONS };
export type { MapUIShellElements, MapPosition };
