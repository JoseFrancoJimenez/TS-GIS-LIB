import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { debounce, generateId } from '@/utils/core';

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
