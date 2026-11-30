import type { TocItem } from '@/widgets/toc';

/**
 * The layers and the groups, from the top. A group has `children`. A layer is
 * on unless it says `visible: false`; a group is open unless it says
 * `expanded: false`; the `id` is unique among all. The `icon` of a layer says
 * what kind of layer it is.
 */
const LAYERS: TocItem[] = [
    { id: 'boundaries', label: 'Boundaries', icon: 'fa-solid fa-border-all' },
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
const FLAT_LAYERS: TocItem[] = [
    { id: 'roads', label: 'Carreteras', icon: 'fa-solid fa-road' },
    { id: 'rivers', label: 'Ríos', visible: false, icon: 'fa-solid fa-water' },
    {
        id: 'lakes',
        label: 'Lagos',
        disabled: true,
        icon: 'fa-solid fa-droplet',
    },
];

export { LAYERS, FLAT_LAYERS };
