import type { Debounced } from './core.types';
let idCounter = 0;

/** Makes an id that is unique within the page: `<prefix>-<n>`. */
const generateId = (prefix: string): string => `${prefix}-${idCounter++}`;

/** Keeps a number inside a range: `value`, but not less than `min` nor more than `max`. */
const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max);

/**
 * Debounces a function. The function will only be executed after the
 * specified timeout has elapsed since the last invocation, with the
 * arguments (and `this`) of that last invocation. The debounced function has
 * a `cancel()` method that drops a call that is waiting.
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

/** Converts nautical miles to kilometres. */
const nauticalMilesToKilometres = (nauticalMiles: number): number => {
    const KILOMETRES_PER_NAUTICAL_MILE = 1.852;
    return nauticalMiles * KILOMETRES_PER_NAUTICAL_MILE;
};

export { generateId, clamp, debounce, downloadBlob, nauticalMilesToKilometres };
