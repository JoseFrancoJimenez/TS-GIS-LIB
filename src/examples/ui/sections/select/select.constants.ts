import type { Layer } from './select.types';

/** The items of the first select: two headings, each followed by its items. */
const KNOWN_ITEMS: string[] = [
    'Transport',
    'Roads',
    'Railways',
    'Airports',
    'Water',
    'Rivers',
    'Lakes',
];

/** The items that are headings, not options, and the icon each is drawn with. */
const HEADING_ICONS: Record<string, string> = {
    Transport: 'fa-truck',
    Water: 'fa-droplet',
};

/** The layers the second select starts with. */
const LAYERS: Layer[] = [
    { name: 'Roads', type: 'Line' },
    { name: 'Rivers', type: 'Line' },
];

/** The layers the page can still add to the second select, in this order. */
const SPARE_LAYERS: Layer[] = [
    { name: 'Buildings', type: 'Polygon' },
    { name: 'Airports', type: 'Point' },
    { name: 'Power lines', type: 'Line' },
];

/** The items of the third select, which has more than fit under it. */
const FLIPPING_ITEMS: string[] = [
    'Roads',
    'Rivers',
    'Buildings',
    'Parks',
    'Railways',
    'Power lines',
    'Airports',
    'Coastline',
    'Borders',
];

export { KNOWN_ITEMS, HEADING_ICONS, LAYERS, SPARE_LAYERS, FLIPPING_ITEMS };
