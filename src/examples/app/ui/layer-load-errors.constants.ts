/** What the layer load errors say. The texts of the app are in English. */
const TEXTS = {
    heading: 'Map layer loading issues',
    pillText: 'Layer loading issues',
    expandLabel: 'Show layer loading issues',
    collapseLabel: 'Collapse layer loading issues',
    /** What it says of a layer that did not load. */
    failed: (layerName: string): string =>
        `Could not load ${layerName} map layer. Refresh the page or try again later.`,
} as const;

export { TEXTS };
