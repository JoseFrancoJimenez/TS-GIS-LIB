import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Slider } from '@/ui/slider';
import type { SliderValueChangeDetail } from '@/ui/slider';

interface SliderBasicExampleElements extends ElemsRecord {
    slider: Slider;
    set: Button;
    note: HTMLElement;
}

/**
 * A slider with the range, the step and where the thumbs start in the markup,
 * as attributes. A button of the page moves the thumbs: that does not
 * dispatch `valuechange`, only what the user does does.
 */
class SliderBasicExample extends WebComponent<SliderBasicExampleElements> {
    static readonly tagName: string = 'slider-basic-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'slider-basic-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/basic.ts';

    afterRender(): void {
        const { slider, set } = this.elems;

        slider.addEventListener('valuechange', this.#onValueChange);
        set.addEventListener('click', this.#onSetClick);
    }

    html(): string {
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            ${seeFiles(SliderBasicExample.examplePath)}
            <div class="demo">
                <${slider} min="0" max="100" step="5" lower-value="20" upper-value="80" data-elem="slider"></${slider}>
                <${button} text="Set 40 to 60" data-elem="set"></${button}>
                <small data-elem="note">The page set 20 to 80: nothing was dispatched.</small>
            </div>
        `;
    }

    /** The user moved a thumb, applied a number or pressed Reset. */
    #onValueChange = (event: Event): void => {
        const { lower, upper } = (event as CustomEvent<SliderValueChangeDetail>)
            .detail;
        this.elems.note.textContent = `valuechange: ${lower} to ${upper}`;
    };

    /** The page moves the thumbs: the slider dispatches nothing. */
    #onSetClick = (): void => {
        const { slider, note } = this.elems;

        slider.lowerValue = 40;
        slider.upperValue = 60;
        note.textContent = 'The page set 40 to 60: nothing was dispatched.';
    };
}

customElements.define(SliderBasicExample.tagName, SliderBasicExample);

export { SliderBasicExample };
