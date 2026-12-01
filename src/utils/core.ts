let idCounter = 0;

/** Unique id within the page, `<prefix>-<n>`. */
const generateId = (prefix: string): string => `${prefix}-${idCounter++}`;

/** `value`, but not less than `min` nor more than `max`. */
const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max);

/** A debounced function, which can also be cancelled. */
type Debounced<Args extends unknown[]> = ((...args: Args) => void) & {
    /** Drops the pending call, if any. */
    cancel(): void;
};

/**
 * Debounces a function. The function will only be executed after the
 * specified timeout has elapsed since the last invocation, with the
 * arguments (and `this`) of that last invocation.
 *
 * @param delegate The function to debounce
 * @param threshold The timeout length in milliseconds
 * @returns The debounced function, with a `cancel()` method
 */
const debounce = <Args extends unknown[]>(
    delegate: (this: unknown, ...args: Args) => void,
    threshold = 100
): Debounced<Args> => {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const debounced = function (this: unknown, ...args: Args): void {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
            timeout = undefined;
            delegate.apply(this, args);
        }, threshold);
    };
    debounced.cancel = (): void => {
        clearTimeout(timeout);
        timeout = undefined;
    };

    return debounced;
};

/**
 * Builds a CSS linear gradient string from an array of colors and a range.
 *
 * @param colors An array of color strings
 * @param min The minimum value of the range
 * @param max The maximum value of the range
 * @returns A CSS linear gradient string
 */
const buildGradient = (colors: string[], min: number, max: number): string => {
    if (colors.length === 0 || max <= min) {
        return '';
    }

    if (colors.length === 1) {
        return colors[0];
    }

    const step = 100 / (colors.length - 1);

    const stops = colors.map((color, index) => `${color} ${index * step}%`);

    return `linear-gradient(90deg, ${stops.join(', ')})`;
};

/**
 * Triggers a download of the provided blob using a temporary anchor element.
 * Creates an object URL, clicks the anchor, then revokes the URL after use.
 * @param blob The file blob to download.
 * @param filename Suggested filename for the downloaded file.
 */
const downloadBlob = (blob: Blob, filename: string): void => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    // attach to document to satisfy Safari
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
};

/**
 * Converts nautical miles to kilometres.
 *
 * @param nauticalMiles Distance in nautical miles.
 * @returns The equivalent distance in kilometres.
 */
const nauticalMilesToKilometres = (nauticalMiles: number): number => {
    const KILOMETRES_PER_NAUTICAL_MILE = 1.852;
    return nauticalMiles * KILOMETRES_PER_NAUTICAL_MILE;
};

/** Converts millimetres to metres. */
const millimetresToMetres = (millimetres: number): number => millimetres * 1e-3;

/** Converts kilometres to metres. */
const kilometresToMetres = (kilometres: number): number => kilometres * 1000;

/** Converts nautical miles to metres. */
const nauticalMilesToMetres = (nauticalMiles: number): number =>
    kilometresToMetres(nauticalMilesToKilometres(nauticalMiles));

/** Converts (international) inches to metres. */
const inchesToMetres = (inches: number): number => inches * 0.0254;

/** Converts (international) feet to metres. */
const feetToMetres = (feet: number): number => feet * 0.3048;

/** Converts (international) miles to metres. */
const milesToMetres = (miles: number): number => miles * 1609.344;

/** Converts US survey inches to metres: a metre is 39.37 of them. */
const usInchesToMetres = (inches: number): number => inches / 39.37;

/** Converts US survey feet to metres: a foot is 1200/3937 of a metre. */
const usFeetToMetres = (feet: number): number => (feet * 1200) / 3937;

/** Converts US survey miles (5280 US survey feet) to metres. */
const usMilesToMetres = (miles: number): number => usFeetToMetres(miles * 5280);

export {
    generateId,
    clamp,
    debounce,
    buildGradient,
    downloadBlob,
    nauticalMilesToKilometres,
    millimetresToMetres,
    kilometresToMetres,
    nauticalMilesToMetres,
    inchesToMetres,
    feetToMetres,
    milesToMetres,
    usInchesToMetres,
    usFeetToMetres,
    usMilesToMetres,
};
