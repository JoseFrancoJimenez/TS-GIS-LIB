import { describe, expect, it } from 'vitest';
import { computeScale } from '@/widgets/scaleLine/scale-line.scale';

describe('computeScale()', () => {
    describe('where there is no scale', () => {
        it.each([NaN, 0, -1, Infinity])(
            'is null for a resolution of %s',
            (resolution) => {
                expect(computeScale(resolution, 'metric', 64)).toBeNull();
            }
        );
    });

    describe('the bar', () => {
        it('is the first round distance that is at least the least width', () => {
            // 10 m a pixel: 100 m is 10 px, 200 m 20 px, 500 m 50 px, 1000 m 100 px.
            expect(computeScale(10, 'metric', 64)).toEqual({
                width: 100,
                label: '1000 m',
            });
        });

        it('is the one before it when that is as wide as the most width', () => {
            expect(computeScale(10, 'metric', 64, 100)).toEqual({
                width: 50,
                label: '500 m',
            });
        });

        it('is the first one when there is no shorter one to use instead', () => {
            expect(computeScale(1, 'metric', 100, 50)).toEqual({
                width: 100,
                label: '100 m',
            });
        });

        it.each([0.5, 1, 3, 7, 25, 90, 300, 4000])(
            'is a round distance of 1, 2 or 5 at %s m a pixel',
            (resolution) => {
                expect(computeScale(resolution, 'metric', 64)?.label).toMatch(
                    /^[125]0* /
                );
            }
        );
    });

    describe('the unit', () => {
        it('is metres below a kilometre, and kilometres from there', () => {
            // The shortest the bar can be is 100 px a pixel of 9.99 m: 999 m.
            expect(computeScale(9.99, 'metric', 100)?.label).toMatch(/ m$/);
            expect(computeScale(10, 'metric', 100)?.label).toBe('1 km');
        });

        it('is millimetres for a very close map', () => {
            expect(computeScale(0.01, 'metric', 64)?.label).toMatch(/ mm$/);
        });

        it('is feet for an imperial map of a few hundred metres', () => {
            expect(computeScale(1, 'imperial', 64)).toEqual({
                width: 152,
                label: '500 ft',
            });
        });

        it('is miles for an imperial map of kilometres', () => {
            expect(computeScale(100, 'imperial', 64)?.label).toMatch(/ mi$/);
        });

        it('is the us system as well', () => {
            expect(computeScale(1, 'us', 64)?.label).toMatch(/ ft$/);
        });

        it('is nautical miles, with decimals when the bar is shorter than one', () => {
            expect(computeScale(10, 'nautical', 64)).toEqual({
                width: 93,
                label: '0.5 NM',
            });
        });
    });
});
