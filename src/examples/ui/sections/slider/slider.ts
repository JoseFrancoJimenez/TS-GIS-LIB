import '../../shared/pair.css';
import { SliderBasicExample } from './basic';
import { SliderDisabledExample } from './disabled';
import { SliderSingleExample } from './single';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Four sliders: one with the upper thumb, one with the lower thumb, one with
 * both thumbs and the range and the step in its attributes, and one that is
 * disabled, which a button of the page turns on and off. Each block is a web
 * component of its own, put in the markup here.
 */
class SliderExample extends WebComponent {
    static readonly tagName: string = 'slider-example';
    static readonly rootClass: RootClasses = ['ui-example', 'slider-example'];
    static readonly title: string = 'Slider';
    static readonly sourcePath: string = 'src/ui/slider/slider.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/slider.ts';
    static readonly description: string =
        'A slider with one thumb (the upper one by default, or thumbs="lower") or with both (thumbs="both"): with both, the user picks a lower and an upper value. Drag a thumb, use the arrow keys or click the track (it moves the thumb that was used last); with both thumbs, a thumb never goes past the other, and the one used last is on top, so two at the same place can be told apart. It dispatches valuechange when the user moves a thumb, and not when the page sets a value. The first one has a single thumb: the upper one, whose value is upperValue (from min to the thumb), and the lower one, whose value is lowerValue (from the thumb to max), with a button of the page that sets them. The lower one has a step of 0.1: a click on the track gives 0.3, never 0.30000000000000004. The second has both thumbs, with its range, step and starting values as attributes, colours on its track, and a button of the page that sets them. The third is disabled, which a button of the page turns on and off.';

    html(): string {
        const { tagName: single } = SliderSingleExample;
        const { tagName: basic } = SliderBasicExample;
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
                    <small>Disabled, and a button turns it on and off.</small>
                    <${disabled}></${disabled}>
                </div>
            </div>
        `;
    }
}

customElements.define(SliderExample.tagName, SliderExample);

export { SliderExample };
