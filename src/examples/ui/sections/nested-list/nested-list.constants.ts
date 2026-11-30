import type { NestedListItem } from '@/ui/nestedList';

/**
 * Groups hold other items, at any depth. A leaf has an `id` and a label that
 * it may leave out; a group has an `id`, a label and its `children`. The `id`
 * is unique among all of them.
 */
const ITEMS: NestedListItem[] = [
    {
        id: 'transport',
        label: 'Transport',
        children: [
            { id: 'roads', label: 'Roads' },
            {
                id: 'railways',
                label: 'Railways',
                children: [
                    { id: 'metro', label: 'Metro' },
                    { id: 'tram', label: 'Tram' },
                ],
            },
            { id: 'airports', label: 'Airports' },
        ],
    },
    {
        id: 'water',
        label: 'Water',
        children: [
            { id: 'rivers', label: 'Rivers' },
            { id: 'lakes', label: 'Lakes' },
        ],
    },
    { id: 'boundaries', label: 'Boundaries' },
];

/**
 * The kind of layer of each leaf, which the page draws after its label. The
 * list gives back the item it was given, and the page looks up what it needs
 * by its `id`.
 */
const KINDS: Record<string, string> = {
    roads: 'Line',
    metro: 'Line',
    tram: 'Line',
    airports: 'Point',
    rivers: 'Line',
    lakes: 'Polygon',
    boundaries: 'Polygon',
};

/** The items of the plain list: leaves with no label. */
const FLAT_ITEMS: NestedListItem[] = [
    { id: 'roads' },
    { id: 'rivers' },
    { id: 'buildings' },
];

export { ITEMS, KINDS, FLAT_ITEMS };
