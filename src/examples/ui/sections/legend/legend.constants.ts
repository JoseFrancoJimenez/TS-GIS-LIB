import type { LegendLayer } from '@/widgets/legend';

/** An image for a symbol: a small drawing in the address itself, so there are no files. */
const drawing = (shapes: string): string =>
    `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">${shapes}</svg>`
    )}`;

const STREET = drawing(
    '<path d="M3 17 17 3" stroke="#555" stroke-width="3" stroke-linecap="round"/>'
);

const CITY = drawing(
    '<circle cx="10" cy="10" r="6" fill="#fff" stroke="#c33" stroke-width="3"/>'
);

const VILLAGE = drawing(
    '<circle cx="10" cy="10" r="3.5" fill="#fff" stroke="#c33" stroke-width="2"/>'
);

/**
 * The layers, from the top. Each has an `id` and a `label`. Under it, an
 * `icon`, a `sublabel` and `entries` are optional: an entry is a `label` with
 * a `color` (a swatch) or a `symbol` (an image), and a `sublabel` of its own if
 * it needs one. A layer is shown unless it says `visible: false`.
 */
const LAYERS: LegendLayer[] = [
    {
        id: 'roads',
        label: 'Roads',
        icon: 'fa-solid fa-road',
        sublabel: 'From the national road network.',
        entries: [
            { label: 'Highway', color: '#d33' },
            { label: 'Main road', color: '#f90' },
            { label: 'Street', symbol: STREET },
            { label: 'Track', sublabel: 'Not paved', color: '#a86' },
        ],
    },
    {
        id: 'places',
        label: 'Places',
        icon: 'fa-solid fa-city',
        entries: [
            { label: 'City', symbol: CITY },
            { label: 'Village', symbol: VILLAGE },
        ],
    },
    {
        id: 'rivers',
        label: 'Rivers',
        icon: 'fa-solid fa-water',
        sublabel: 'A layer with no entries: only its text.',
        visible: false,
    },
];

export { LAYERS };
