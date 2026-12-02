import type { Badge } from '@/ui/badges';
import type { GisTocItem } from '@/widgets/gisToc';

/**
 * The marks the page puts on layers: an icon, its own words for it, and a tone
 * that gives it a colour. The toc does not know what any of them means.
 */
const BADGES = {
    filtered: {
        id: 'filtered',
        icon: 'fa-solid fa-filter',
        label: 'Filtered',
        tone: 'info',
        // A button: the toc tells the page when it is pressed.
        clickable: true,
    },
    outdated: {
        id: 'outdated',
        icon: 'fa-solid fa-clock',
        label: 'Data is out of date',
        tone: 'warning',
    },
    failed: {
        id: 'failed',
        icon: 'fa-solid fa-triangle-exclamation',
        label: 'Could not load',
        tone: 'error',
    },
} as const satisfies Record<string, Badge>;

/**
 * The layers and the groups, from the top. A group has `children`. A layer is
 * on unless it says `visible: false`; a group is open unless it says
 * `expanded: false`; the `id` is unique among all. The `icon` of a layer says
 * what kind of layer it is, and its `badges`, any number of them, what the page
 * says of it.
 */
const LAYERS: GisTocItem[] = [
    {
        id: 'boundaries',
        label: 'Boundaries',
        icon: 'fa-solid fa-border-all',
        badges: [BADGES.filtered, BADGES.outdated],
    },
    {
        id: 'transport',
        label: 'Transport',
        children: [
            { id: 'roads', label: 'Roads', icon: 'fa-solid fa-road' },
            {
                id: 'railways',
                label: 'Railways',
                visible: false,
                icon: 'fa-solid fa-train',
            },
            {
                id: 'public',
                label: 'Public transport',
                expanded: false,
                children: [
                    {
                        id: 'metro',
                        label: 'Metro',
                        icon: 'fa-solid fa-train-subway',
                    },
                    {
                        id: 'tram',
                        label: 'Tram',
                        icon: 'fa-solid fa-train-tram',
                    },
                ],
            },
        ],
    },
    { id: 'water', label: 'Water', icon: 'fa-solid fa-water' },
    {
        id: 'buildings',
        label: 'Buildings',
        visible: false,
        icon: 'fa-solid fa-building',
    },
];

/**
 * A plain list of layers, in Spanish, with an icon each, one of which cannot be
 * changed.
 */
const FLAT_LAYERS: GisTocItem[] = [
    { id: 'roads', label: 'Carreteras', icon: 'fa-solid fa-road' },
    { id: 'rivers', label: 'Ríos', visible: false, icon: 'fa-solid fa-water' },
    {
        id: 'lakes',
        label: 'Lagos',
        disabled: true,
        icon: 'fa-solid fa-droplet',
    },
];

export { BADGES, LAYERS, FLAT_LAYERS };
