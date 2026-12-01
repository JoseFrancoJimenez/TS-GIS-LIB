/** A debounced function, which can also be cancelled. */
type Debounced<Args extends unknown[]> = ((...args: Args) => void) & {
    /** Drops the pending call, if any. */
    cancel(): void;
};

export type { Debounced };
