/** What the layers filter adds to the filter of the library. The texts of the app are in English. */
const TEXTS = {
    /** The hint of the button of the notice, which opens the table of contents. */
    openToc: 'Open the table of contents',
    /** What the filter says of a layer that is hidden: there is nothing to filter. */
    hiddenNotice:
        'This layer is hidden. Turn it on in the table of contents to filter it.',
    details: 'Details',
    /** What the user can do, one line each. */
    help: [
        'Filter points by their value — points with a value inside the selected range are shown; others are hidden.',
        'Choose layer — use the top dropdown to select which layer to filter. A layer that is hidden has to be turned on in the table of contents before it can be filtered.',
        'Adjust the range — drag the two handles within the slider or alter the numbers within the input boxes to adjust the range.',
        'Press Apply to finalize the filtered data points within the selected layer. Press Reset to remove its filter and set the slider to the full range.',
        'Each layer keeps its filter when you choose another one. The table of contents marks the layers that are filtered with a funnel, and the active filters are listed under the buttons: use × to remove one.',
    ],
} as const;

/** Icon of the button of the notice (Font Awesome, as in the panel's close button). */
const ICONS = {
    toc: 'fa-solid fa-layer-group',
} as const;

/** Name of the event dispatched when the user asks, in the notice, to see the table of contents. */
const TOC_REQUEST_EVENT = 'tocrequest';

export { TEXTS, ICONS, TOC_REQUEST_EVENT };
