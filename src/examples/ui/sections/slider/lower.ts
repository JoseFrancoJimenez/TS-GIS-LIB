import '../../shared/demo.css';
import './slider.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Slider } from '@/ui/slider';
import type { SliderValueChangeDetail } from '@/ui/slider';

interface SliderLowerExampleElements extends ElemsRecord {
    slider: Slider;
    set: Button;
    note: HTMLElement;
}

/**
 * A slider with the lower thumb (`thumbs="lower"`): its value is `lowerValue`, and
 * it goes from the thumb to `max`. Its step has decimals (0.1): a click on the
 * track gives 0.3, and not 0.30000000000000004. A button of the page moves the thumb: that does not dispatch
 * `valuechange`, only what the user does does.
 */
class SliderLowerExample extends WebComponent<SliderLowerExampleElements> {
    static readonly tagName: string = 'slider-lower-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'slider-lower-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/lower.ts';

    afterRender(): void {
        const { slider, set } = this.elems;

        slider.addEventListener('valuechange', this.#onValueChange);
        set.addEventListener('click', this.#onSetClick);
    }

    html(): string {
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            ${seeFiles(SliderLowerExample.examplePath)}
            <div class="demo slider-demo">
                <${slider} thumbs="lower" min="0" max="1" step="0.1" lower-value="0.6" lower-label="From" data-elem="slider"></${slider}>
                <${button} text="Set from 0.3" data-elem="set"></${button}>
                <small data-elem="note">The page set from 0.6: nothing was dispatched.</small>
            </div>
        `;
    }

    /** The user moved the thumb. */
    #onValueChange = (event: Event): void => {
        const { lower } = (event as CustomEvent<SliderValueChangeDetail>)
            .detail;
        this.elems.note.textContent = `valuechange: from ${lower}`;
    };

    /** The page moves the thumb: the slider dispatches nothing. */
    #onSetClick = (): void => {
        const { slider, note } = this.elems;

        slider.lowerValue = 0.3;
        note.textContent = 'The page set from 0.3: nothing was dispatched.';
    };
}

customElements.define(SliderLowerExample.tagName, SliderLowerExample);

export { SliderLowerExample };
