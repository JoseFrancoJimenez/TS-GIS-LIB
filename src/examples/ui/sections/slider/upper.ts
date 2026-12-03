import '../../shared/demo.css';
import './slider.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Slider } from '@/ui/slider';
import type { SliderValueChangeDetail } from '@/ui/slider';

interface SliderUpperExampleElements extends ElemsRecord {
    slider: Slider;
    set: Button;
    note: HTMLElement;
}

/**
 * A slider with the upper thumb, which is what a slider has when it does not say
 * `thumbs`: its value is `upperValue`, and it goes from `min` to the thumb. A button of the page moves the thumb: that does not dispatch
 * `valuechange`, only what the user does does.
 */
class SliderUpperExample extends WebComponent<SliderUpperExampleElements> {
    static readonly tagName: string = 'slider-upper-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'slider-upper-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/upper.ts';

    afterRender(): void {
        const { slider, set } = this.elems;

        slider.addEventListener('valuechange', this.#onValueChange);
        set.addEventListener('click', this.#onSetClick);
    }

    html(): string {
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            ${seeFiles(SliderUpperExample.examplePath)}
            <div class="demo slider-demo">
                <${slider} min="0" max="100" step="5" upper-value="40" upper-label="Up to" data-elem="slider"></${slider}>
                <${button} text="Set up to 70" data-elem="set"></${button}>
                <small data-elem="note">The page set up to 40: nothing was dispatched.</small>
            </div>
        `;
    }

    /** The user moved the thumb. */
    #onValueChange = (event: Event): void => {
        const { upper } = (event as CustomEvent<SliderValueChangeDetail>)
            .detail;
        this.elems.note.textContent = `valuechange: up to ${upper}`;
    };

    /** The page moves the thumb: the slider dispatches nothing. */
    #onSetClick = (): void => {
        const { slider, note } = this.elems;

        slider.upperValue = 70;
        note.textContent = 'The page set up to 70: nothing was dispatched.';
    };
}

customElements.define(SliderUpperExample.tagName, SliderUpperExample);

export { SliderUpperExample };
