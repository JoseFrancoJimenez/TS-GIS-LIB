import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    debounce,
    feetToMetres,
    generateId,
    inchesToMetres,
    kilometresToMetres,
    milesToMetres,
    millimetresToMetres,
    nauticalMilesToKilometres,
    nauticalMilesToMetres,
    usFeetToMetres,
    usInchesToMetres,
    usMilesToMetres,
} from '@/utils/core';

describe('length conversions to metres', () => {
    it('knows the metric prefixes', () => {
        expect(millimetresToMetres(1)).toBeCloseTo(0.001, 9);
        expect(kilometresToMetres(1)).toBe(1000);
    });

    it('knows the international inch, foot and mile', () => {
        expect(inchesToMetres(1)).toBeCloseTo(0.0254, 10);
        expect(feetToMetres(1)).toBeCloseTo(0.3048, 10);
        expect(milesToMetres(1)).toBeCloseTo(1609.344, 6);
    });

    it('has a foot of 12 inches and a mile of 5280 feet', () => {
        expect(feetToMetres(1)).toBeCloseTo(inchesToMetres(12), 10);
        expect(milesToMetres(1)).toBeCloseTo(feetToMetres(5280), 6);
    });

    it('knows the US survey inch, foot and mile', () => {
        expect(usInchesToMetres(1)).toBeCloseTo(0.0254, 5);
        expect(usFeetToMetres(1)).toBeCloseTo(0.3048006, 7);
        expect(usMilesToMetres(1)).toBeCloseTo(1609.3472, 4);
    });

    it('has a US survey foot of 12 inches', () => {
        expect(usFeetToMetres(1)).toBeCloseTo(usInchesToMetres(12), 9);
    });

    it('has a nautical mile of 1.852 kilometres, which is 1852 metres', () => {
        expect(nauticalMilesToKilometres(1)).toBeCloseTo(1.852, 10);
        expect(nauticalMilesToMetres(1)).toBeCloseTo(1852, 6);
    });

    it('scales with the amount', () => {
        expect(kilometresToMetres(2.5)).toBe(2500);
        expect(feetToMetres(10)).toBeCloseTo(3.048, 10);
        expect(nauticalMilesToMetres(2)).toBeCloseTo(3704, 6);
    });
});

describe('generateId', () => {
    it('returns a different id on every call', () => {
        const ids = [generateId('box'), generateId('box'), generateId('tab')];

        expect(new Set(ids).size).toBe(3);
        expect(ids[0]).toMatch(/^box-\d+$/);
        expect(ids[2]).toMatch(/^tab-\d+$/);
    });
});

describe('debounce', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('runs once, after the threshold, with the last arguments', () => {
        const delegate = vi.fn();
        const debounced = debounce(
            (a: number, b: string) => delegate(a, b),
            100
        );

        debounced(1, 'a');
        vi.advanceTimersByTime(50);
        debounced(2, 'b');
        vi.advanceTimersByTime(99);
        expect(delegate).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1);
        expect(delegate).toHaveBeenCalledTimes(1);
        expect(delegate).toHaveBeenCalledWith(2, 'b');
    });

    it('can run again after it has fired', () => {
        const delegate = vi.fn();
        const debounced = debounce(delegate);

        debounced();
        vi.advanceTimersByTime(100);
        debounced();
        vi.advanceTimersByTime(100);

        expect(delegate).toHaveBeenCalledTimes(2);
    });

    it('keeps `this`', () => {
        const seen: unknown[] = [];
        const owner = {
            run: debounce(function (this: unknown) {
                seen.push(this);
            }, 10),
        };

        owner.run();
        vi.advanceTimersByTime(10);

        expect(seen).toEqual([owner]);
    });

    it('drops the pending call when cancelled', () => {
        const delegate = vi.fn();
        const debounced = debounce(delegate, 100);

        debounced();
        debounced.cancel();
        vi.advanceTimersByTime(500);

        expect(delegate).not.toHaveBeenCalled();
    });
});
