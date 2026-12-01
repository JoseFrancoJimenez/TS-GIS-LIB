import type { LayerFilter } from '../state';
import type { Feature } from './range-filter.types';

/**
 * The function that says which features of a layer stay: the ones whose
 * `property` is a number between the two values of the filter, both included.
 * A feature with no number there, or one that is not a number, does not stay.
 */
const createRangeFilter =
    (property: string, { lower, upper }: LayerFilter) =>
    (feature: object): boolean => {
        const value = (feature as Feature).get(property);
        return typeof value === 'number' && value >= lower && value <= upper;
    };

export { createRangeFilter };
