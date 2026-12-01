// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slider } from '@/ui/slider/slider';
import type { SliderValueChangeDetail } from '@/ui/slider';

const create = (attrs: Record<string, string> = {}): Slider => {
    const element = new Slider();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    return document.body.appendChild(element);
};

/** What the page hears of the slider: the `detail` of each `valuechange`. */
const listen = (slider: Slider) => {
    const details: SliderValueChangeDetail[] = [];
    slider.addEventListener('valuechange', (event) =>
        details.push((event as CustomEvent<SliderValueChangeDetail>).detail)
    );
    return details;
};

/** The user drags a thumb to `value`: the range changes and says `input`. */
const drag = (range: HTMLInputElement, value: number): void => {
    range.value = String(value);
    range.dispatchEvent(new Event('input', { bubbles: true }));
};

/** The user types `text` in a number field and leaves it. */
const type = (input: HTMLInputElement, text: string): void => {
    input.value = text;
    input.dispatchEvent(new Event('blur'));
};

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

describe('Slider', () => {
    describe('what it renders', () => {
        it('is a range from 0 to 100 by 1, with the thumbs at the ends', () => {
            const slider = create();
            const { lowerRange, upperRange, lowerInput, upperInput } =
                slider.elems;

            expect([slider.min, slider.max, slider.step]).toEqual([0, 100, 1]);
            expect([slider.lowerValue, slider.upperValue]).toEqual([0, 100]);
            for (const element of [lowerRange, upperRange]) {
                expect(element.type).toBe('range');
                expect([element.min, element.max, element.step]).toEqual([
                    '0',
                    '100',
                    '1',
                ]);
            }
            expect(lowerRange.value).toBe('0');
            expect(upperRange.value).toBe('100');
            expect(lowerInput.type).toBe('number');
            expect(lowerInput.value).toBe('0');
            expect(upperInput.value).toBe('100');
        });

        it('takes the range, the step and the thumbs from the attributes', () => {
            const slider = create({
                min: '600',
                max: '960',
                step: '10',
                'lower-value': '700',
                'upper-value': '900',
            });
            const { lowerRange, upperRange, lowerInput, upperInput } =
                slider.elems;

            expect([lowerRange.min, lowerRange.max, lowerRange.step]).toEqual([
                '600',
                '960',
                '10',
            ]);
            expect([lowerRange.value, lowerInput.value]).toEqual([
                '700',
                '700',
            ]);
            expect([upperRange.value, upperInput.value]).toEqual([
                '900',
                '900',
            ]);
        });

        it('has the texts in English, and names the thumbs with them', () => {
            const slider = create();
            const {
                lowerLabel,
                upperLabel,
                lowerRange,
                upperRange,
                lowerInput,
                upperInput,
                reset,
            } = slider.elems;

            expect(lowerLabel.textContent).toBe('Minimum value');
            expect(upperLabel.textContent).toBe('Maximum value');
            expect(lowerRange.getAttribute('aria-label')).toBe('Minimum value');
            expect(upperRange.getAttribute('aria-label')).toBe('Maximum value');
            expect(lowerInput.title).toBe(
                'Press Enter or click outside to apply the minimum value'
            );
            expect(upperInput.title).toBe(
                'Press Enter or click outside to apply the maximum value'
            );
            expect(reset.text).toBe('Reset');
            expect(reset.title).toBe('Reset slider');
        });
    });

    describe('what the attributes can say', () => {
        it('keeps the thumbs inside the range', () => {
            const slider = create({
                min: '10',
                max: '20',
                'lower-value': '0',
                'upper-value': '50',
            });

            expect([slider.lowerValue, slider.upperValue]).toEqual([10, 20]);
        });

        it('does not let the lower thumb past the upper one', () => {
            const slider = create({
                'lower-value': '80',
                'upper-value': '30',
            });

            expect([slider.lowerValue, slider.upperValue]).toEqual([30, 30]);
        });

        it('never has a max below the min', () => {
            const slider = create({ min: '50', max: '20' });

            expect([slider.min, slider.max]).toEqual([50, 50]);
        });

        it('ignores what is not a number, and a step that is not above zero', () => {
            const slider = create({
                min: 'abc',
                max: '',
                step: '0',
                'lower-value': 'x',
            });

            expect([slider.min, slider.max, slider.step]).toEqual([0, 100, 1]);
            expect(slider.lowerValue).toBe(0);
        });

        it('says where the thumbs are, as a part of the range, for the CSS', () => {
            const slider = create({
                min: '0',
                max: '200',
                'lower-value': '50',
                'upper-value': '150',
            });

            expect(slider.style.getPropertyValue('--slider-lower-ratio')).toBe(
                '0.25'
            );
            expect(slider.style.getPropertyValue('--slider-upper-ratio')).toBe(
                '0.75'
            );
        });

        it('hides the number fields with hide-inputs, as a property too', () => {
            const slider = create();

            slider.hideInputs = true;
            expect(slider.hasAttribute('hide-inputs')).toBe(true);

            slider.hideInputs = false;
            expect(slider.hideInputs).toBe(false);
        });

        it('draws a gradient on the track, and goes back to the default one', () => {
            const slider = create();

            slider.gradient = 'linear-gradient(90deg, red, blue)';
            expect(slider.style.getPropertyValue('--slider-gradient')).toBe(
                'linear-gradient(90deg, red, blue)'
            );

            slider.gradient = '';
            expect(slider.style.getPropertyValue('--slider-gradient')).toBe('');
        });
    });

    describe('what the page sets', () => {
        it('moves the inputs when it sets the range or the thumbs', () => {
            const slider = create();
            const { lowerRange, upperInput } = slider.elems;

            slider.configure({ min: 600, max: 960, step: 5 });
            slider.lowerValue = 700;
            slider.upperValue = 800;

            expect([lowerRange.min, lowerRange.max, lowerRange.step]).toEqual([
                '600',
                '960',
                '5',
            ]);
            expect(lowerRange.value).toBe('700');
            expect(upperInput.value).toBe('800');
        });

        it('does not dispatch valuechange', () => {
            const slider = create();
            const details = listen(slider);

            slider.lowerValue = 20;
            slider.upperValue = 70;
            slider.reset();

            expect(details).toEqual([]);
        });

        it('sets the values before it is in the page, and shows them when it is', () => {
            const slider = new Slider().configure({
                min: 10,
                max: 20,
                lowerValue: 12,
                upperValue: 18,
                gradient: 'linear-gradient(90deg, red, blue)',
            });

            document.body.append(slider);

            expect(slider.elems.lowerRange.value).toBe('12');
            expect(slider.elems.upperRange.value).toBe('18');
            expect(slider.style.getPropertyValue('--slider-gradient')).not.toBe(
                ''
            );
        });

        it('changes every text of the slider', () => {
            const slider = create();
            slider.configure({
                lowerLabel: 'Min',
                upperLabel: 'Max',
                lowerInputTitle: 'min title',
                upperInputTitle: 'max title',
                resetLabel: 'Clear',
                resetTitle: 'Clear it',
            });
            const {
                lowerLabel,
                upperLabel,
                lowerRange,
                upperRange,
                lowerInput,
                upperInput,
                reset,
            } = slider.elems;

            expect([lowerLabel.textContent, upperLabel.textContent]).toEqual([
                'Min',
                'Max',
            ]);
            expect(lowerRange.getAttribute('aria-label')).toBe('Min');
            expect(upperRange.getAttribute('aria-label')).toBe('Max');
            expect([lowerInput.title, upperInput.title]).toEqual([
                'min title',
                'max title',
            ]);
            expect([reset.text, reset.title]).toEqual(['Clear', 'Clear it']);
        });
    });

    describe('when the user moves a thumb', () => {
        it('moves the thumb, follows it in the attribute and dispatches valuechange', () => {
            const slider = create();
            const details = listen(slider);

            drag(slider.elems.lowerRange, 30);

            expect(slider.lowerValue).toBe(30);
            expect(slider.getAttribute('lower-value')).toBe('30');
            expect(slider.elems.lowerInput.value).toBe('30');
            expect(details).toEqual([{ lower: 30, upper: 100 }]);
        });

        it('moves the upper thumb too', () => {
            const slider = create();
            const details = listen(slider);

            drag(slider.elems.upperRange, 60);

            expect(slider.upperValue).toBe(60);
            expect(details).toEqual([{ lower: 0, upper: 60 }]);
        });

        it('stops a thumb at the other one, and brings the range back', () => {
            const slider = create({ 'upper-value': '80' });
            const details = listen(slider);

            drag(slider.elems.lowerRange, 90);

            expect(slider.lowerValue).toBe(80);
            expect(slider.elems.lowerRange.value).toBe('80');
            expect(details).toEqual([{ lower: 80, upper: 80 }]);
        });

        it('says nothing when the thumb is where it was', () => {
            const slider = create({ 'upper-value': '80' });
            drag(slider.elems.lowerRange, 80);
            const details = listen(slider);

            drag(slider.elems.lowerRange, 90);

            expect(details).toEqual([]);
        });

        it('puts the thumb used last above the other', () => {
            const slider = create();
            const { lowerRange, upperRange } = slider.elems;
            const active = 'slider__range--active';
            expect(lowerRange.classList.contains(active)).toBe(true);

            upperRange.dispatchEvent(new Event('pointerdown'));
            expect(upperRange.classList.contains(active)).toBe(true);
            expect(lowerRange.classList.contains(active)).toBe(false);

            lowerRange.dispatchEvent(new Event('focus'));
            expect(lowerRange.classList.contains(active)).toBe(true);
            expect(upperRange.classList.contains(active)).toBe(false);
        });
    });

    describe('when the user types a number', () => {
        it('applies it when the field loses the focus', () => {
            const slider = create();
            const details = listen(slider);

            type(slider.elems.lowerInput, '25');

            expect(slider.lowerValue).toBe(25);
            expect(slider.elems.lowerRange.value).toBe('25');
            expect(details).toEqual([{ lower: 25, upper: 100 }]);
        });

        it('applies it with Enter, and leaves the field', () => {
            const slider = create();
            const details = listen(slider);
            const { upperInput } = slider.elems;
            upperInput.value = '70';
            const blur = vi.spyOn(upperInput, 'blur');

            upperInput.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
            );

            expect(slider.upperValue).toBe(70);
            expect(blur).toHaveBeenCalled();
            expect(details).toContainEqual({ lower: 0, upper: 70 });
        });

        it('does nothing with another key', () => {
            const slider = create();
            const details = listen(slider);
            const { upperInput } = slider.elems;
            upperInput.value = '70';

            upperInput.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'a' })
            );

            expect(slider.upperValue).toBe(100);
            expect(details).toEqual([]);
        });

        it('keeps it inside the range and not past the other thumb', () => {
            const slider = create({ 'lower-value': '40' });

            type(slider.elems.upperInput, '10');

            expect(slider.upperValue).toBe(40);
            expect(slider.elems.upperInput.value).toBe('40');
        });

        it('goes back to what it was when it is empty, and says nothing', () => {
            const slider = create({ 'lower-value': '40' });
            const details = listen(slider);

            type(slider.elems.lowerInput, '');

            expect(slider.lowerValue).toBe(40);
            expect(slider.elems.lowerInput.value).toBe('40');
            expect(details).toEqual([]);
        });

        it('says nothing when the number is the one it had', () => {
            const slider = create({ 'lower-value': '40' });
            const details = listen(slider);

            type(slider.elems.lowerInput, '40');

            expect(details).toEqual([]);
        });
    });

    describe('when the user clicks the track', () => {
        /** A click at `clientX` on a track that is 200 wide and starts at 0. */
        const clickRail = (slider: Slider, clientX: number): void => {
            vi.spyOn(
                slider.elems.rail,
                'getBoundingClientRect'
            ).mockReturnValue({ left: 0, width: 200 } as DOMRect);
            slider.elems.rail.dispatchEvent(
                new MouseEvent('click', { clientX, bubbles: true })
            );
        };

        it('moves the thumb used last there, to the nearest step', () => {
            const slider = create({ step: '10' });
            const details = listen(slider);

            clickRail(slider, 94);

            expect(slider.lowerValue).toBe(50);
            expect(details).toEqual([{ lower: 50, upper: 100 }]);
        });

        it('moves the upper thumb when it was the last used', () => {
            const slider = create({ step: '10' });
            slider.elems.upperRange.dispatchEvent(new Event('pointerdown'));

            clickRail(slider, 100);

            expect(slider.upperValue).toBe(50);
            expect(slider.lowerValue).toBe(0);
        });

        it('stays inside the range', () => {
            const slider = create({ 'lower-value': '20' });
            slider.elems.upperRange.dispatchEvent(new Event('pointerdown'));

            clickRail(slider, 5000);
            expect(slider.upperValue).toBe(100);

            clickRail(slider, -300);
            expect(slider.upperValue).toBe(20);
        });

        it('does nothing when what was clicked is a thumb', () => {
            const slider = create();
            const details = listen(slider);

            slider.elems.lowerRange.dispatchEvent(
                new MouseEvent('click', { clientX: 150, bubbles: true })
            );

            expect(details).toEqual([]);
            expect(slider.lowerValue).toBe(0);
        });
    });

    describe('reset', () => {
        it('puts the thumbs at the ends when the user presses the button, and says it', () => {
            const slider = create({
                'lower-value': '30',
                'upper-value': '60',
            });
            const details = listen(slider);

            slider.elems.reset.click();

            expect([slider.lowerValue, slider.upperValue]).toEqual([0, 100]);
            expect(slider.elems.lowerRange.value).toBe('0');
            expect(slider.elems.upperInput.value).toBe('100');
            expect(details).toEqual([{ lower: 0, upper: 100 }]);
        });

        it('says nothing when the thumbs are at the ends already', () => {
            const slider = create();
            const details = listen(slider);

            slider.elems.reset.click();

            expect(details).toEqual([]);
        });

        it('puts the thumbs at the ends of the new range when the page calls it', () => {
            const slider = create({ min: '10', max: '20' });
            slider.lowerValue = 14;
            slider.upperValue = 16;

            slider.reset();

            expect([slider.lowerValue, slider.upperValue]).toEqual([10, 20]);
        });
    });

    it('dispatches valuechange so that it bubbles', () => {
        const slider = create();
        const onChange = vi.fn();
        document.body.addEventListener('valuechange', onChange);

        drag(slider.elems.lowerRange, 10);

        expect(onChange).toHaveBeenCalledTimes(1);
    });
});
