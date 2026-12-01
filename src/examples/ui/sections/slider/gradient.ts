import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { TEMPERATURE_COLORS, TEMPERATURE_RANGE } from './slider.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Slider } from '@/ui/slider';
import type { SliderValueChangeDetail } from '@/ui/slider';
import { buildGradient } from '@/utils/core';

interface SliderGradientExampleElements extends ElemsRecord {
    slider: Slider;
    note: HTMLElement;
}

/**
 * A slider whose track shows colours, and whose texts are the page's: they are
 * in French, set as attributes, since the slider has no language of its own.
 * The gradient is built from the colours and the range, so it is set in
 * `afterRender()`.
 */
class SliderGradientExample extends WebComponent<SliderGradientExampleElements> {
    static readonly tagName: string = 'slider-gradient-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'slider-gradient-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/slider/gradient.ts';

    afterRender(): void {
        const { slider } = this.elems;
        const { min, max } = TEMPERATURE_RANGE;

        slider.gradient = buildGradient(TEMPERATURE_COLORS, min, max);
        slider.addEventListener('valuechange', this.#onValueChange);
    }

    html(): string {
        const { tagName: slider } = Slider;
        const { min, max } = TEMPERATURE_RANGE;

        return `
            ${seeFiles(SliderGradientExample.examplePath)}
            <div class="demo">
                <${slider} min="${min}" max="${max}"
                    lower-label="Température minimale"
                    upper-label="Température maximale"
                    lower-input-title="Entrée, ou un clic à côté, applique la température minimale"
                    upper-input-title="Entrée, ou un clic à côté, applique la température maximale"
                    reset-label="Réinitialiser"
                    reset-title="Réinitialiser le curseur"
                    data-elem="slider"></${slider}>
                <small data-elem="note">Nothing was dispatched yet.</small>
            </div>
        `;
    }

    #onValueChange = (event: Event): void => {
        const { lower, upper } = (event as CustomEvent<SliderValueChangeDetail>)
            .detail;
        this.elems.note.textContent = `valuechange: ${lower} to ${upper} °C`;
    };
}

customElements.define(SliderGradientExample.tagName, SliderGradientExample);

export { SliderGradientExample };
