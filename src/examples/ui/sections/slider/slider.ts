import '../../shared/pair.css';
import { SliderBasicExample } from './basic';
import { SliderDecimalsExample } from './decimals';
import { SliderDisabledExample } from './disabled';
import { SliderGradientExample } from './gradient';
import { SliderSingleExample } from './single';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Five examples: sliders with a single thumb (the upper one, and the lower
 * one), one with both thumbs and the range and the step in its attributes, one
 * with colours on the track and texts in another language, sliders with a step
 * that has decimals, and sliders that are disabled. Each one is a web component
 * of its own, put in the markup here.
 */
class SliderExample extends WebComponent {
    static readonly tagName: string = 'slider-example';
    static readonly rootClass: RootClasses = ['ui-example', 'slider-example'];
    static readonly title: string = 'Slider';
    static readonly sourcePath: string = 'src/ui/slider/slider.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/slider.ts';
    static readonly description: string =
        'A slider with one thumb (the upper one by default, or thumbs="lower") or with both (thumbs="both"): with both, the user picks a lower and an upper value. Drag a thumb, use the arrow keys or click the track (it moves the thumb that was used last); with both thumbs, a thumb never goes past the other, and the one used last is on top, so two at the same place can be told apart. It dispatches valuechange when the user moves a thumb, and not when the page sets a value. The first one has a single thumb: the upper one, whose value is upperValue (from min to the thumb), and the lower one, whose value is lowerValue (from the thumb to max), with a button of the page that sets them. The second has both thumbs, with its range, step and starting values as attributes, and a button of the page that sets them. The third has colours on the track and the names of its two thumbs in French: the slider has no language of its own, the page sets them. The fourth has steps with decimals (0.1, 0.25 from 1.5, 0.001): a click on the track gives the value with the decimals of the step and of min, never 0.30000000000000004. The fifth is disabled: by the attribute, which a button of the page turns on and off, and by a disabled fieldset around it.';

    html(): string {
        const { tagName: single } = SliderSingleExample;
        const { tagName: basic } = SliderBasicExample;
        const { tagName: gradient } = SliderGradientExample;
        const { tagName: decimals } = SliderDecimalsExample;
        const { tagName: disabled } = SliderDisabledExample;

        return `
            <div class="pair">
                <div>
                    <small>One thumb: the upper one, and the lower one.</small>
                    <${single}></${single}>
                </div>

                <div>
                    <small>Both thumbs; range, step and thumbs as attributes.</small>
                    <${basic}></${basic}>
                </div>

                <div>
                    <small>A gradient on the track, and the names of the page.</small>
                    <${gradient}></${gradient}>
                </div>

                <div>
                    <small>A step with decimals.</small>
                    <${decimals}></${decimals}>
                </div>

                <div>
                    <small>Disabled, by the attribute and by a fieldset.</small>
                    <${disabled}></${disabled}>
                </div>
            </div>
        `;
    }
}

customElements.define(SliderExample.tagName, SliderExample);

export { SliderExample };
