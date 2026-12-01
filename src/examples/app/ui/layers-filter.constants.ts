/** What the layers filter says. The texts of the app are in English. */
const TEXTS = {
    /** The name of the field that picks the layer. */
    layerLabel: 'Choose a layer to filter',
    /** The names of the two numbers of the slider: what they are measured in goes after. */
    lowerLabel: (unit: string): string => `Minimum value (${unit})`,
    upperLabel: (unit: string): string => `Maximum value (${unit})`,
    apply: 'Apply',
    reset: 'Reset',
    details: 'Details',
    /** What the user can do, one line each. */
    help: [
        'Filter points by their value — points with a value inside the selected range are shown; others are hidden.',
        'Choose layer — use the top dropdown to select which layer to filter.',
        'Adjust the range — drag the two handles within the slider or alter the numbers within the input boxes to adjust the range.',
        'Press Apply to finalize the filtered data points within the selected layer. Press Reset to reset the slider to the full range.',
    ],
} as const;

/** Icons of the two buttons (Font Awesome, as in the panel's close button). */
const ICONS = {
    apply: 'fa-solid fa-check',
    reset: 'fa-solid fa-rotate',
} as const;

export { TEXTS, ICONS };
