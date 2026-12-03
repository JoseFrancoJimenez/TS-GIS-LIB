import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Slider } from '@/ui/slider';
import type { SliderValueChangeDetail } from '@/ui/slider';

interface SliderSingleExampleElements extends ElemsRecord {
    upper: Slider;
    lower: Slider;
    set: Button;
    note: HTMLElement;
}

/**
 * Sliders with one thumb. The first has the upper thumb, which is what a slider
 * has when it does not say `thumbs`: its value is `upperValue`, and it goes
 * from `min` to the thumb. The second says `thumbs="lower"`: its value is
 * `lowerValue`, and it goes from the thumb to `max`. A button of the page moves
 * the thumbs: that does not dispatch `valuechange`, only what the user does
 * does.
 */
class SliderSingleExample extends WebComponent<SliderSingleExampleElements> {
    static readonly tagName: string = 'slider-single-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'slider-single-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/single.ts';

    afterRender(): void {
        const { upper, lower, set } = this.elems;

        upper.addEventListener('valuechange', this.#onUpperChange);
        lower.addEventListener('valuechange', this.#onLowerChange);
        set.addEventListener('click', this.#onSetClick);
    }

    html(): string {
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            ${seeFiles(SliderSingleExample.examplePath)}
            <div class="demo">
                <small>The upper thumb (the default): from min to the thumb.</small>
                <${slider} min="0" max="100" step="5" upper-value="40" upper-label="Up to" data-elem="upper"></${slider}>
                <small>The lower thumb: from the thumb to max.</small>
                <${slider} thumbs="lower" min="0" max="100" step="5" lower-value="60" lower-label="From" data-elem="lower"></${slider}>
                <${button} text="Set up to 70, from 30" data-elem="set"></${button}>
                <small data-elem="note">The page set up to 40 and from 60: nothing was dispatched.</small>
            </div>
        `;
    }

    /** The user moved the upper thumb. */
    #onUpperChange = (event: Event): void => {
        const { upper } = (event as CustomEvent<SliderValueChangeDetail>)
            .detail;
        this.elems.note.textContent = `valuechange: up to ${upper}`;
    };

    /** The user moved the lower thumb. */
    #onLowerChange = (event: Event): void => {
        const { lower } = (event as CustomEvent<SliderValueChangeDetail>)
            .detail;
        this.elems.note.textContent = `valuechange: from ${lower}`;
    };

    /** The page moves the thumbs: the sliders dispatch nothing. */
    #onSetClick = (): void => {
        const { upper, lower, note } = this.elems;

        upper.upperValue = 70;
        lower.lowerValue = 30;
        note.textContent =
            'The page set up to 70 and from 30: nothing was dispatched.';
    };
}

customElements.define(SliderSingleExample.tagName, SliderSingleExample);

export { SliderSingleExample };
