import { describe, expect, it } from 'vitest';
import { hexToRgba } from '@/utils/color';

describe('hexToRgba', () => {
    it('converts 6-digit and 3-digit hex, with or without #', () => {
        expect(hexToRgba('#ff8000')).toBe('rgba(255, 128, 0, 1)');
        expect(hexToRgba('ff8000')).toBe('rgba(255, 128, 0, 1)');
        expect(hexToRgba('#f80')).toBe('rgba(255, 136, 0, 1)');
        expect(hexToRgba('#FFF')).toBe('rgba(255, 255, 255, 1)');
    });

    it('applies the given alpha', () => {
        expect(hexToRgba('#000', 0.5)).toBe('rgba(0, 0, 0, 0.5)');
    });

    it('limits alpha to 0–1', () => {
        expect(hexToRgba('#000', 2)).toBe('rgba(0, 0, 0, 1)');
        expect(hexToRgba('#000', -1)).toBe('rgba(0, 0, 0, 0)');
    });

    it('keeps the opacity written in 4 and 8-digit hex', () => {
        expect(hexToRgba('#ff800080')).toBe('rgba(255, 128, 0, 0.502)');
        expect(hexToRgba('#f808')).toBe('rgba(255, 136, 0, 0.533)');
        expect(hexToRgba('#ff8000ff')).toBe('rgba(255, 128, 0, 1)');
    });

    it('lets an explicit alpha win over the one in the hex', () => {
        expect(hexToRgba('#ff800080', 1)).toBe('rgba(255, 128, 0, 1)');
        expect(hexToRgba('#ff800080', 0)).toBe('rgba(255, 128, 0, 0)');
    });

    it('rejects values that are not hex colours', () => {
        for (const value of ['red', '#zzz', '', '#12', '#12345', '#1234567']) {
            expect(() => hexToRgba(value)).toThrow(TypeError);
        }
    });
});
