import { describe, expect, it } from 'vitest';
import { Color, buildGradient } from '@/components/color';

describe('Color', () => {
    describe('fromRgb', () => {
        it('is made from the channels, and the opacity', () => {
            expect(Color.fromRgb(10, 20, 30).toRgba()).toBe(
                'rgba(10, 20, 30, 1)'
            );
            expect(Color.fromRgb(10, 20, 30, 0.5).toRgba()).toBe(
                'rgba(10, 20, 30, 0.5)'
            );
        });

        it('rounds the channels and keeps them inside their range', () => {
            expect(Color.fromRgb(1.4, 1.6, 254.5).toRgba()).toBe(
                'rgba(1, 2, 255, 1)'
            );
            expect(Color.fromRgb(300, -5, 10).toHex()).toBe('#ff000a');
            expect(Color.fromRgb(0, 0, 0, 3).alpha).toBe(1);
            expect(Color.fromRgb(0, 0, 0, -1).alpha).toBe(0);
        });
    });

    describe('fromArray', () => {
        it('is made from three or four numbers', () => {
            expect(Color.fromArray([10, 20, 30]).toArray()).toEqual([
                10, 20, 30, 1,
            ]);
            expect(Color.fromArray([10, 20, 30, 0.5]).toArray()).toEqual([
                10, 20, 30, 0.5,
            ]);
        });

        it('throws for anything else', () => {
            for (const channels of [
                [],
                [1, 2],
                [1, 2, 3, 4, 5],
                [1, 2, Number.NaN],
                [1, 2, Number.POSITIVE_INFINITY],
            ]) {
                expect(() => Color.fromArray(channels)).toThrow(TypeError);
            }
        });
    });

    describe('fromHex', () => {
        it('reads #rrggbb, with or without the #, in any case', () => {
            expect(Color.fromHex('#ff8000').toArray()).toEqual([
                255, 128, 0, 1,
            ]);
            expect(Color.fromHex('ff8000').toArray()).toEqual([255, 128, 0, 1]);
            expect(Color.fromHex('#FF8000').toArray()).toEqual([
                255, 128, 0, 1,
            ]);
        });

        it('reads #rgb, where each digit is doubled', () => {
            expect(Color.fromHex('#f80').toArray()).toEqual([255, 136, 0, 1]);
            expect(Color.fromHex('FFF').toArray()).toEqual([255, 255, 255, 1]);
        });

        it('takes the opacity as a second argument', () => {
            expect(Color.fromHex('#ff8000', 0.5).toArray()).toEqual([
                255, 128, 0, 0.5,
            ]);
            expect(Color.fromHex('#ff8000', 0).alpha).toBe(0);
        });

        it('throws for what is not #rrggbb', () => {
            for (const text of [
                '',
                'red',
                '#zzzzzz',
                '#zzz',
                '#f8',
                '#f808',
                '#ff800',
                '#ff800080',
                'rgb(1, 2, 3)',
            ]) {
                expect(() => Color.fromHex(text), text).toThrow(TypeError);
            }
        });
    });

    describe('parse', () => {
        it('reads #rgb and #rrggbb', () => {
            expect(Color.parse('#fff').toHex()).toBe('#ffffff');
            expect(Color.parse('#4575b4').toHex()).toBe('#4575b4');
            expect(Color.parse('4575b4').toHex()).toBe('#4575b4');
        });

        it('reads rgb() and rgba()', () => {
            expect(Color.parse('rgb(10, 20, 30)').toRgba()).toBe(
                'rgba(10, 20, 30, 1)'
            );
            expect(Color.parse('rgba(10,20,30,.5)').toRgba()).toBe(
                'rgba(10, 20, 30, 0.5)'
            );
        });

        it('ignores the spaces and the case', () => {
            expect(Color.parse('  RGB( 1 , 2 , 3 )  ').toHex()).toBe('#010203');
        });

        it('throws for what it does not read', () => {
            for (const text of [
                '',
                'red',
                '#ff',
                'var(--color)',
                'hsl(0, 100%, 50%)',
                'rgb(10 20 30)',
                'rgb(-1, 2, 3)',
                'rgb(1, 2)',
                'rgb(1, 2, 3, 4, 5)',
                'rgb(1, 2, x)',
                'rgb(1, 2, 3',
            ]) {
                expect(() => Color.parse(text), text).toThrow(TypeError);
            }
        });
    });

    describe('what it says', () => {
        const color = Color.fromRgb(69, 117, 180, 0.5);

        it('has its channels', () => {
            expect([color.red, color.green, color.blue, color.alpha]).toEqual([
                69, 117, 180, 0.5,
            ]);
            expect(color.toArray()).toEqual([69, 117, 180, 0.5]);
        });

        it('writes #rrggbb, without the opacity', () => {
            expect(color.toHex()).toBe('#4575b4');
            expect(Color.fromRgb(0, 0, 0).toHex()).toBe('#000000');
        });

        it('writes rgb() without the opacity, and rgba() with it', () => {
            expect(color.toRgb()).toBe('rgb(69, 117, 180)');
            expect(color.toRgba()).toBe('rgba(69, 117, 180, 0.5)');
        });

        it('gives another opacity without changing the colour', () => {
            const faded = color.withAlpha(0.25);

            expect(faded.toRgba()).toBe('rgba(69, 117, 180, 0.25)');
            expect(color.alpha).toBe(0.5);
            expect(color.withAlpha(2).alpha).toBe(1);
            expect(color.withAlpha(-1).alpha).toBe(0);
        });
    });
});

describe('buildGradient', () => {
    const colors = (...texts: string[]): Color[] =>
        texts.map((text) => Color.parse(text));

    it('spreads the colours evenly from left to right', () => {
        expect(buildGradient(colors('#ff0000', '#0000ff'))).toBe(
            'linear-gradient(90deg, rgba(255, 0, 0, 1) 0%, rgba(0, 0, 255, 1) 100%)'
        );
        expect(
            buildGradient(colors('#000', 'rgb(136, 136, 136)', '#ffffff'))
        ).toBe(
            'linear-gradient(90deg, rgba(0, 0, 0, 1) 0%, rgba(136, 136, 136, 1) 50%, rgba(255, 255, 255, 1) 100%)'
        );
    });

    it('keeps the opacity of the colours', () => {
        expect(
            buildGradient(colors('rgba(0, 0, 0, 0.5)', 'rgba(0, 0, 0, 0)'))
        ).toBe(
            'linear-gradient(90deg, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0) 100%)'
        );
    });

    it('is the colour itself for one colour', () => {
        expect(buildGradient(colors('#ff0000'))).toBe('rgba(255, 0, 0, 1)');
    });

    it('is empty for no colours', () => {
        expect(buildGradient([])).toBe('');
    });
});
