import type { TocItem } from '@/widgets/toc';

/**
 * The layers and the groups, from the top. A group has `children`. A layer is
 * on unless it says `visible: false`; a group is open unless it says
 * `expanded: false`; the `id` is unique among all.
 */
const LAYERS: TocItem[] = [
    { id: 'boundaries', label: 'Boundaries' },
    {
        id: 'transport',
        label: 'Transport',
        children: [
            { id: 'roads', label: 'Roads' },
            { id: 'railways', label: 'Railways', visible: false },
            {
                id: 'public',
                label: 'Public transport',
                expanded: false,
                children: [
                    { id: 'metro', label: 'Metro' },
                    { id: 'tram', label: 'Tram' },
                ],
            },
        ],
    },
    { id: 'water', label: 'Water' },
    { id: 'buildings', label: 'Buildings', visible: false },
];

/** A plain list of layers, in Spanish, one of which cannot be changed. */
const FLAT_LAYERS: TocItem[] = [
    { id: 'roads', label: 'Carreteras' },
    { id: 'rivers', label: 'Ríos', visible: false },
    { id: 'lakes', label: 'Lagos', disabled: true },
];

export { LAYERS, FLAT_LAYERS };
