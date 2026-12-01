/** What the layer load errors say. The texts of the app are in English. */
const TEXTS = {
    heading: 'Map layer loading issues',
    pillText: 'Layer loading issues',
    expandLabel: 'Show layer loading issues',
    collapseLabel: 'Collapse layer loading issues',
    /** What it says of a layer that did not load. */
    failed: (layerName: string): string =>
        `Could not load ${layerName} map layer.`,
    /** The button that asks the map to load a layer again. */
    retry: 'Try again',
    /** The hint of that button: which layer it is for. */
    retryTitle: (layerName: string): string =>
        `Try loading the ${layerName} map layer again`,
} as const;

/** Icon of the retry button (Font Awesome, as in the panel's close button). */
const RETRY_ICON = 'fa-solid fa-rotate-right';

export { TEXTS, RETRY_ICON };
