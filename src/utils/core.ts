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

export {
    generateId,
    clamp,
    debounce,
    buildGradient,
    downloadBlob,
    nauticalMilesToKilometres,
};
