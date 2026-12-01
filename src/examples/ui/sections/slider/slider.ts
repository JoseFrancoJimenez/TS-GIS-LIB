import '../../shared/pair.css';
import { SliderBasicExample } from './basic';
import { SliderGradientExample } from './gradient';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Two sliders: one with the range and the step in its attributes, and one with
 * a gradient on the track and texts in another language. Each one is a web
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
        'A range with two thumbs: the user picks a lower and an upper value. Drag a thumb, use the arrow keys, click the track (it moves the thumb that was used last), or type a number in a field and press Enter or leave it; a thumb never goes past the other, and the one used last is on top, so two at the same place can be told apart. The Reset button puts both at the ends. The slider dispatches valuechange when the user moves a thumb, and not when the page sets a value. The first one has its range, step and starting values as attributes, and a button of the page that sets the thumbs. The second has a gradient on the track, built from colours, and its texts in French: the slider has no language of its own, the page sets them. Add hide-inputs to leave out the number fields.';

    html(): string {
        const { tagName: basic } = SliderBasicExample;
        const { tagName: gradient } = SliderGradientExample;

        return `
            <div class="pair">
                <div>
                    <small>Range, step and thumbs as attributes.</small>
                    <${basic}></${basic}>
                </div>

                <div>
                    <small>A gradient on the track, and the texts of the page.</small>
                    <${gradient}></${gradient}>
                </div>
            </div>
        `;
    }
}

customElements.define(SliderExample.tagName, SliderExample);

export { SliderExample };
