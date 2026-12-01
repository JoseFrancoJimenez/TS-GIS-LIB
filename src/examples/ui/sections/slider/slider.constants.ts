/** The colours of the track of the second slider, from the coldest to the warmest. */
const TEMPERATURE_COLORS: string[] = [
    '#4575b4',
    '#91bfdb',
    '#e0f3f8',
    '#ffffbf',
    '#fee090',
    '#fc8d59',
    '#d73027',
];

/** The range of the second slider, in degrees Celsius. */
const TEMPERATURE_RANGE = { min: -40, max: 40 } as const;

export { TEMPERATURE_COLORS, TEMPERATURE_RANGE };
