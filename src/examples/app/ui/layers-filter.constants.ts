/** What the layers filter says. The texts of the app are in English. */
const TEXTS = {
    /** The name of the field that picks the layer. */
    layerLabel: 'Choose a layer to filter',
    /** What the field says while no layer is picked. */
    layerPlaceholder: 'Choose a layer',
    /** The hint of the button of the notice, which opens the table of contents. */
    openToc: 'Open the table of contents',
    /** What the filter says of a layer that is hidden: there is nothing to filter. */
    hiddenNotice:
        'This layer is hidden. Turn it on in the table of contents to filter it.',
    /** The names of the two numbers of the slider: what they are measured in goes after. */
    lowerLabel: (unit: string): string => `Minimum value (${unit})`,
    upperLabel: (unit: string): string => `Maximum value (${unit})`,
    apply: 'Apply',
    reset: 'Reset',
    details: 'Details',
    /** What the user can do, one line each. */
    help: [
        'Filter points by their value — points with a value inside the selected range are shown; others are hidden.',
        'Choose layer — use the top dropdown to select which layer to filter. A layer that is hidden has to be turned on in the table of contents before it can be filtered.',
        'Adjust the range — drag the two handles within the slider or alter the numbers within the input boxes to adjust the range.',
        'Press Apply to finalize the filtered data points within the selected layer. Press Reset to remove its filter and set the slider to the full range.',
        'Each layer keeps its filter when you choose another one. The table of contents marks the layers that are filtered with a funnel, and the active filters are listed under the buttons: use × to remove one.',
    ],
    /** The heading of the list of the layers that are filtered now. */
    activeHeading: 'Active filters',
    /** One line of that list: the range a layer is filtered by. */
    range: (lower: number, upper: number, unit: string): string =>
        `${lower} to ${upper} ${unit}`,
    /** The hint of the × that removes the filter of a layer. */
    removeTitle: (layerName: string): string =>
        `Remove the filter of ${layerName}`,
} as const;

/** Icons of the buttons (Font Awesome, as in the panel's close button). */
const ICONS = {
    apply: 'fa-solid fa-check',
    reset: 'fa-solid fa-rotate',
    remove: 'fa-solid fa-xmark',
    toc: 'fa-solid fa-layer-group',
} as const;

/** Name of the event dispatched when the user asks, in the notice, to see the table of contents. */
const TOC_REQUEST_EVENT = 'tocrequest';

export { TEXTS, ICONS, TOC_REQUEST_EVENT };
