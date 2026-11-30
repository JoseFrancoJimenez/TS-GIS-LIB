import { LAYER_NAMES } from './typeahead.constants';

/**
 * A source for data the page already has: it filters the layers by name. It is
 * `async` because a source always returns a promise.
 */
const findLayers = async (query: string): Promise<string[]> =>
    LAYER_NAMES.filter((name) =>
        name.toLowerCase().includes(query.toLowerCase())
    );

export { findLayers };
