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

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

describe('Slider', () => {
    describe('what it renders', () => {
        it('is a range from 0 to 100 by 1, with the thumbs at the ends', () => {
            const slider = create();
            const { lowerRange, upperRange } = slider.elems;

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
        });

        it('takes the range, the step and the thumbs from the attributes', () => {
            const slider = create({
                min: '600',
                max: '960',
                step: '10',
                'lower-value': '700',
                'upper-value': '900',
            });
            const { lowerRange, upperRange } = slider.elems;

            expect([lowerRange.min, lowerRange.max, lowerRange.step]).toEqual([
                '600',
                '960',
                '10',
            ]);
            expect(lowerRange.value).toBe('700');
            expect(upperRange.value).toBe('900');
        });

        it('names the thumbs in English', () => {
            const slider = create();
            const { lowerRange, upperRange } = slider.elems;

            expect(lowerRange.getAttribute('aria-label')).toBe('Minimum value');
            expect(upperRange.getAttribute('aria-label')).toBe('Maximum value');
        });

        it('has only the track and the two thumbs: no number fields, no buttons', () => {
            const slider = create();

            expect(slider.querySelectorAll('input[type=range]')).toHaveLength(
                2
            );
            expect(slider.querySelector('input[type=number]')).toBeNull();
            expect(slider.querySelector('button, button-component')).toBeNull();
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

        it('tells assistive technology that a thumb goes up to the other one', () => {
            const slider = create({
                'lower-value': '30',
                'upper-value': '70',
            });
            const { lowerRange, upperRange } = slider.elems;

            expect(lowerRange.getAttribute('aria-valuemax')).toBe('70');
            expect(upperRange.getAttribute('aria-valuemin')).toBe('30');

            slider.lowerValue = 50;
            slider.upperValue = 90;

            expect(lowerRange.getAttribute('aria-valuemax')).toBe('90');
            expect(upperRange.getAttribute('aria-valuemin')).toBe('50');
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
        it('moves the thumbs when it sets the range or the values', () => {
            const slider = create();
            const { lowerRange, upperRange } = slider.elems;

            slider.configure({ min: 600, max: 960, step: 5 });
            slider.lowerValue = 700;
            slider.upperValue = 800;

            expect([lowerRange.min, lowerRange.max, lowerRange.step]).toEqual([
                '600',
                '960',
                '5',
            ]);
            expect(lowerRange.value).toBe('700');
            expect(upperRange.value).toBe('800');
        });

        it('does not dispatch valuechange', () => {
            const slider = create();
            const details = listen(slider);

            slider.lowerValue = 20;
            slider.upperValue = 70;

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

        it('changes the names of the thumbs', () => {
            const slider = create();
            slider.configure({ lowerLabel: 'Min', upperLabel: 'Max' });
            const { lowerRange, upperRange } = slider.elems;

            expect(lowerRange.getAttribute('aria-label')).toBe('Min');
            expect(upperRange.getAttribute('aria-label')).toBe('Max');
        });
    });

    describe('when the user moves a thumb', () => {
        it('moves the thumb, follows it in the attribute and dispatches valuechange', () => {
            const slider = create();
            const details = listen(slider);

            drag(slider.elems.lowerRange, 30);

            expect(slider.lowerValue).toBe(30);
            expect(slider.getAttribute('lower-value')).toBe('30');
            expect(slider.elems.lowerRange.value).toBe('30');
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

    describe('when the user clicks the track', () => {
        /** A click at `clientX` on a track that is 200 wide and starts at 0. */
        const clickRail = (slider: Slider, clientX: number): void => {
            vi.spyOn(
                slider.elems.rail,
                'getBoundingClientRect'
            ).mockReturnValue({
                left: 0,
                width: 200,
            } as DOMRect);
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

    describe('when it is disabled', () => {
        it('is on unless it says disabled', () => {
            const slider = create();

            expect(slider.disabled).toBe(false);
            expect(slider.elems.lowerRange.disabled).toBe(false);
            expect(slider.elems.upperRange.disabled).toBe(false);
        });

        it('turns the two thumbs off with the attribute, and on again', () => {
            const slider = create({ disabled: '' });
            const { lowerRange, upperRange } = slider.elems;

            expect(slider.disabled).toBe(true);
            expect([lowerRange.disabled, upperRange.disabled]).toEqual([
                true,
                true,
            ]);

            slider.disabled = false;
            expect(slider.hasAttribute('disabled')).toBe(false);
            expect([lowerRange.disabled, upperRange.disabled]).toEqual([
                false,
                false,
            ]);
        });

        it('turns them off with the property', () => {
            const slider = create();

            slider.disabled = true;

            expect(slider.getAttribute('disabled')).toBe('');
            expect(slider.elems.lowerRange.disabled).toBe(true);
        });

        it('ignores a click on the track', () => {
            const slider = create({ step: '10', disabled: '' });
            const details = listen(slider);
            vi.spyOn(
                slider.elems.rail,
                'getBoundingClientRect'
            ).mockReturnValue({
                left: 0,
                width: 200,
            } as DOMRect);

            slider.elems.rail.dispatchEvent(
                new MouseEvent('click', { clientX: 100, bubbles: true })
            );

            expect(details).toEqual([]);
            expect(slider.lowerValue).toBe(0);
        });

        it('ignores a click on the track when a disabled fieldset around it turns it off', () => {
            const fieldset = document.body.appendChild(
                document.createElement('fieldset')
            );
            fieldset.disabled = true;
            const slider = fieldset.appendChild(new Slider());
            const details = listen(slider);
            vi.spyOn(
                slider.elems.rail,
                'getBoundingClientRect'
            ).mockReturnValue({
                left: 0,
                width: 200,
            } as DOMRect);

            slider.elems.rail.dispatchEvent(
                new MouseEvent('click', { clientX: 100, bubbles: true })
            );

            expect(details).toEqual([]);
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
