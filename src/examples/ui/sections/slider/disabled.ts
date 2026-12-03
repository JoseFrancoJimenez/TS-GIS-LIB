import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Slider } from '@/ui/slider';

interface SliderDisabledExampleElements extends ElemsRecord {
    slider: Slider;
    toggle: Button;
    note: HTMLElement;
}

/**
 * Sliders that cannot be moved. The first has the `disabled` attribute, and a
 * button of the page turns it on and off: while it is off the thumbs do not
 * move, with the mouse, the keys or a click on the track. The second is inside a
 * disabled `<fieldset>`, which turns off its controls, as it does with any form
 * control.
 */
class SliderDisabledExample extends WebComponent<SliderDisabledExampleElements> {
    static readonly tagName: string = 'slider-disabled-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'slider-disabled-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/disabled.ts';

    afterRender(): void {
        this.elems.toggle.addEventListener('click', this.#onToggleClick);
    }

    html(): string {
        const { tagName: slider } = Slider;
        const { tagName: button } = Button;

        return `
            ${seeFiles(SliderDisabledExample.examplePath)}
            <div class="demo">
                <${slider} thumbs="both" lower-value="30" upper-value="70" disabled data-elem="slider"></${slider}>
                <${button} text="Turn it on" data-elem="toggle"></${button}>
                <small data-elem="note">It has the disabled attribute.</small>
                <fieldset disabled>
                    <legend>A disabled fieldset</legend>
                    <${slider} thumbs="both" lower-value="20" upper-value="60"></${slider}>
                </fieldset>
            </div>
        `;
    }

    /** The page turns the first slider on or off. */
    #onToggleClick = (): void => {
        const { slider, toggle, note } = this.elems;

        slider.disabled = !slider.disabled;
        toggle.text = slider.disabled ? 'Turn it on' : 'Turn it off';
        note.textContent = slider.disabled
            ? 'It has the disabled attribute.'
            : 'It does not have the disabled attribute: move it.';
    };
}

customElements.define(SliderDisabledExample.tagName, SliderDisabledExample);

export { SliderDisabledExample };
