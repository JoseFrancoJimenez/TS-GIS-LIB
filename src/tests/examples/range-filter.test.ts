// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createRangeFilter } from '../../examples/app/map/range-filter';

/** A feature of the map, as the filter sees it: it only reads a property. */
const feature = (properties: Record<string, unknown>): object => ({
    get: (name: string) => properties[name],
});

describe('createRangeFilter', () => {
    const keep = createRangeFilter('temp', { lower: -10, upper: 5 });

    it('keeps the points whose number is inside the range, limits included', () => {
        expect(keep(feature({ temp: -10 }))).toBe(true);
        expect(keep(feature({ temp: 0 }))).toBe(true);
        expect(keep(feature({ temp: 5 }))).toBe(true);
    });

    it('hides the points whose number is outside the range', () => {
        expect(keep(feature({ temp: -10.5 }))).toBe(false);
        expect(keep(feature({ temp: 5.5 }))).toBe(false);
    });

    it('hides the points that have no number, or one that is not', () => {
        expect(keep(feature({}))).toBe(false);
        expect(keep(feature({ temp: null }))).toBe(false);
        expect(keep(feature({ temp: '0' }))).toBe(false);
    });

    it('reads the property it is made for, and not another', () => {
        expect(keep(feature({ mag: 0 }))).toBe(false);
        expect(keep(feature({ temp: 0, mag: 99 }))).toBe(true);
    });
});
