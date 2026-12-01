import '../../shared/demo.css';
import '../../shared/layout.css';
import './legend.css';
import { LAYERS } from './legend.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Legend } from '@/widgets/legend';

interface LegendExampleElements extends ElemsRecord {
    legend: Legend;
    flip: Button;
    reverse: Button;
    order: HTMLElement;
}

/**
 * A legend of three layers, and what the page does with it. The legend and the
 * buttons are in the markup; the layers are set in `afterRender()`.
 */
class LegendExample extends WebComponent<LegendExampleElements> {
    static readonly tagName: string = 'legend-example';
    static readonly rootClass: RootClasses = ['ui-example', 'legend-example'];
    static readonly title: string = 'Legend';
    static readonly sourcePath: string = 'src/widgets/legend/legend.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/legend/legend.ts';
    static readonly description: string =
        'A card for each layer, which the user opens to see what the symbols and the colours of the layer stand for. It knows nothing about the map: the page gives it the layers, and tells it which ones to show and in what order. The first layer has an icon, a line of text and four entries, with a colour or an image each; the second has two entries with an image; the third has only its text, and starts hidden. The buttons under the legend are the page: it shows and hides the third layer (a card that is open stays open) and reverses the order of the cards, which the line under them says.';

    afterRender(): void {
        const { legend, flip, reverse } = this.elems;

        legend.layers = LAYERS;

        flip.addEventListener('click', this.#onFlipClick);
        reverse.addEventListener('click', this.#onReverseClick);
        this.#showOrder();
    }

    html(): string {
        const { tagName: legend } = Legend;
        const { tagName: button } = Button;

        return `
            <div class="demo legend-demo">
                <${legend} data-elem="legend"></${legend}>

                <!-- The page tells the legend which layers to show, and in what
                     order. None of it is up to the user. -->
                <div class="row">
                    <${button} text="Turn Rivers on or off" data-elem="flip"></${button}>
                    <${button} text="Reverse the order" data-elem="reverse"></${button}>
                </div>
                <small data-elem="order"></small>
            </div>
        `;
    }

    #onFlipClick = (): void => {
        const { legend } = this.elems;

        // `layers` has the legend as it is now, so it says whether it is on.
        const rivers = legend.layers.find((layer) => layer.id === 'rivers');
        legend.setVisible('rivers', !rivers?.visible);
    };

    #onReverseClick = (): void => {
        const { legend } = this.elems;

        legend.order = [...legend.order].reverse();
        this.#showOrder();
    };

    #showOrder(): void {
        const { legend, order } = this.elems;

        order.textContent = `order: ${legend.order.join(', ')}`;
    }
}

customElements.define(LegendExample.tagName, LegendExample);

export { LegendExample };
