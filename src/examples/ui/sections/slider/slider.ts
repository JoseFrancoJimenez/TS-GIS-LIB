import '../../shared/pair.css';
import { SliderBasicExample } from './basic';
import { SliderGradientExample } from './gradient';
import { SliderSingleExample } from './single';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Three examples: sliders with a single thumb (the upper one, and the lower
 * one), one with both thumbs and the range and the step in its attributes, and
 * one with colours on the track and texts in another language. Each one is a web component of its own, put in the
 * markup here.
 */
class SliderExample extends WebComponent {
    static readonly tagName: string = 'slider-example';
    static readonly rootClass: RootClasses = ['ui-example', 'slider-example'];
    static readonly title: string = 'Slider';
    static readonly sourcePath: string = 'src/ui/slider/slider.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/slider.ts';
    static readonly description: string =
        'A slider with one thumb (the upper one by default, or thumbs="lower") or with both (thumbs="both"): with both, the user picks a lower and an upper value. Drag a thumb, use the arrow keys or click the track (it moves the thumb that was used last); with both thumbs, a thumb never goes past the other, and the one used last is on top, so two at the same place can be told apart. It dispatches valuechange when the user moves a thumb, and not when the page sets a value. The first one has a single thumb: the upper one, whose value is upperValue (from min to the thumb), and the lower one, whose value is lowerValue (from the thumb to max), with a button of the page that sets them. The second has both thumbs, with its range, step and starting values as attributes, and a button of the page that sets them. The third has colours on the track and the names of its two thumbs in French: the slider has no language of its own, the page sets them.';

    html(): string {
        const { tagName: single } = SliderSingleExample;
        const { tagName: basic } = SliderBasicExample;
        const { tagName: gradient } = SliderGradientExample;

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
            </div>
        `;
    }
}

customElements.define(SliderExample.tagName, SliderExample);

export { SliderExample };
