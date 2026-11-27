import type { ElemsRecord } from '@/components';

/** Layout directions of a toolbar. The first one is the default. */
const TOOLBAR_ORIENTATIONS = ['vertical', 'horizontal'] as const;

type ToolbarOrientation = (typeof TOOLBAR_ORIENTATIONS)[number];

/**
 * DOM elements managed by the Toolbar component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface ToolbarElements extends ElemsRecord {
    items: HTMLElement;
}

export { TOOLBAR_ORIENTATIONS };
export type { ToolbarOrientation, ToolbarElements };
