import type { TocBadge } from '@/widgets/toc';

/** The marks that the table of contents of the app puts on a layer. The texts of the app are in English. */
const BADGES = {
    /** The state filters the layer: it does not show all its points. */
    filtered: {
        id: 'filtered',
        icon: 'fa-solid fa-filter',
        label: 'Filtered',
        tone: 'info',
        // Pressing it opens the filter of the layer (`connectLayerTools()`).
        clickable: true,
    },
    /** The map could not load the layer: its switch is off too. */
    failed: {
        id: 'failed',
        icon: 'fa-solid fa-triangle-exclamation',
        label: 'Could not load',
        tone: 'error',
    },
} as const satisfies Record<string, TocBadge>;

export { BADGES };
