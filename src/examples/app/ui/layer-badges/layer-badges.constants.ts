import type { Badge } from '@/ui/badges';

/** The marks that the widgets of the app put on a layer. The texts of the app are in English. */
const BADGES = {
    /** The state filters the layer: it does not show all its points. */
    filtered: {
        id: 'filtered',
        icon: 'fa-solid fa-filter',
        label: 'Filtered',
        tone: 'info',
        // Pressing it opens the filter of the layer (`connectLayerTools()` of the application).
        clickable: true,
    },
    /** The map could not load the layer: its switch is off too. */
    failed: {
        id: 'failed',
        icon: 'fa-solid fa-triangle-exclamation',
        label: 'Could not load',
        tone: 'error',
    },
} as const satisfies Record<string, Badge>;

export { BADGES };
