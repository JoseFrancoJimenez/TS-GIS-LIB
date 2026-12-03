import type { Debounced } from './core.types';
let idCounter = 0;

/**
 * Makes an id that is unique within the page.
 *
 * @param prefix - What the id starts with.
 * @returns `<prefix>-<n>`, where `n` counts the ids made so far.
 */
const generateId = (prefix: string): string => `${prefix}-${idCounter++}`;

/**
 * Keeps a number inside a range.
 *
 * @param value - The number.
 * @param min - The least it can be.
 * @param max - The most it can be.
 * @returns `value`, but not less than `min` nor more than `max`.
 */
const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max);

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

export { generateId, clamp, debounce, downloadBlob, nauticalMilesToKilometres };
