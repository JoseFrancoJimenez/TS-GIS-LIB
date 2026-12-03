import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Slider } from '@/ui/slider';
import type { SliderValueChangeDetail } from '@/ui/slider';

interface SliderDecimalsExampleElements extends ElemsRecord {
    tenths: Slider;
    quarters: Slider;
    thousandths: Slider;
    note: HTMLElement;
}

/**
 * Sliders whose `step` has decimals. A click on the track gives the value of
 * the nearest step with the decimals of `step` and `min`, and no more: 0.3, and
 * not 0.30000000000000004, which is what `0 + 3 * 0.1` is. The note says the
 * value the last slider that was moved has.
 */
class SliderDecimalsExample extends WebComponent<SliderDecimalsExampleElements> {
    static readonly tagName: string = 'slider-decimals-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'slider-decimals-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/decimals.ts';

    afterRender(): void {
        const { tenths, quarters, thousandths } = this.elems;

        tenths.addEventListener('valuechange', this.#onValueChange);
        quarters.addEventListener('valuechange', this.#onValueChange);
        thousandths.addEventListener('valuechange', this.#onValueChange);
    }

    html(): string {
        const { tagName: slider } = Slider;

        return `
            ${seeFiles(SliderDecimalsExample.examplePath)}
            <div class="demo">
                <small>step="0.1", from 0 to 1.</small>
                <${slider} min="0" max="1" step="0.1" upper-value="0.3" data-elem="tenths"></${slider}>
                <small>min="1.5" step="0.25", from 1.5 to 7.5.</small>
                <${slider} min="1.5" max="7.5" step="0.25" upper-value="4.5" data-elem="quarters"></${slider}>
                <small>step="0.001", from 0 to 1.</small>
                <${slider} min="0" max="1" step="0.001" upper-value="0.007" data-elem="thousandths"></${slider}>
                <small data-elem="note">Click the track of a slider.</small>
            </div>
        `;
    }

    /** The user moved a thumb: the note says the value, with the decimals it has. */
    #onValueChange = (event: Event): void => {
        const { upper } = (event as CustomEvent<SliderValueChangeDetail>)
            .detail;
        const { step } = event.target as Slider;

        this.elems.note.textContent = `step ${step}: valuechange up to ${upper}`;
    };
}

customElements.define(SliderDecimalsExample.tagName, SliderDecimalsExample);

export { SliderDecimalsExample };
