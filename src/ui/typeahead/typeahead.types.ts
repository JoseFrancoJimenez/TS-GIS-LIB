import type { ElemsRecord } from '@/components';

/**
 * Finds the items for what the user typed. It always returns a promise, so
 * that the data that is already there and the data that has to be asked for
 * are used in the same way: an `async` function that filters a list is enough.
 *
 * `signal` is aborted when the answer is no longer wanted (the user typed
 * more, picked an item, left the field...): a request can take it to be
 * cancelled, as `fetch(url, { signal })` does, and a function that has no use
 * for it can leave it out.
 */
type TypeaheadSource<T> = (
    query: string,
    signal: AbortSignal
) => Promise<readonly T[]>;

/** Payload of the `valuechange` event: the item the user picked. */
type TypeaheadValueChangeDetail<T> = { value: T };

/** Payload of the `searcherror` event: what was searched and why it failed. */
type TypeaheadSearchErrorDetail = { query: string; error: unknown };

/**
 * DOM elements managed by the Typeahead component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface TypeaheadElements extends ElemsRecord {
    field: HTMLElement;
    input: HTMLInputElement;
    status: HTMLElement;
}

export type {
    TypeaheadSource,
    TypeaheadValueChangeDetail,
    TypeaheadSearchErrorDetail,
    TypeaheadElements,
};
