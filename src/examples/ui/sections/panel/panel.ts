import '../../shared/layout.css';
import '../../shared/stage.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Panel } from '@/ui/panel';

interface PanelExampleElements extends ElemsRecord {
    layersButton: Button;
    legendButton: Button;
    stage: HTMLElement;
    layers: Panel;
    legend: Panel;
}

/**
 * Two panels, each opened by a button. Opening one closes the other: the page
 * does it, not the panel. The panels are in the markup, with their content as
 * their children.
 */
class PanelExample extends WebComponent<PanelExampleElements> {
    static readonly tagName: string = 'panel-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Panel';
    static readonly sourcePath: string = 'src/ui/panel/panel.ts';
    static readonly description: string =
        'Opening one panel closes the other (the page does it, not the panel). Escape or the close button closes the open one.';

    /** Each button opens its panel, and the stage hears when one opens. */
    afterRender(): void {
        const { layersButton, legendButton, stage, layers, legend } =
            this.elems;

        layersButton.addEventListener('click', () => layers.toggle());
        legendButton.addEventListener('click', () => legend.toggle());

        // Whoever manages the panels decides how they relate to each other.
        stage.addEventListener('openchange', this.#onOpenChange);
    }

    html(): string {
        const { tagName: button } = Button;
        const { tagName: panel } = Panel;

        return `
            <div class="row">
                <${button} text="Layers" data-elem="layersButton"></${button}>
                <${button} text="Legend" data-elem="legendButton"></${button}>
            </div>

            <div class="stage" data-elem="stage">
                <!-- The panel that starts open has the \`open\` attribute. -->
                <${panel} label="Layers" open style="--panel-width: 14rem" data-elem="layers">
                    <ul style="margin: 0; padding-left: 1.25rem">
                        <li>Roads</li>
                        <li>Rivers</li>
                        <li>Buildings</li>
                    </ul>
                </${panel}>

                <${panel} label="Legend" style="--panel-width: 14rem" data-elem="legend">
                    <ul style="margin: 0; padding-left: 1.25rem">
                        <li>Primary</li>
                        <li>Secondary</li>
                        <li>Tertiary</li>
                    </ul>
                </${panel}>
            </div>
        `;
    }

    /** The panel that opened stays; the other one closes. */
    #onOpenChange = (event: Event): void => {
        const opened = event.target as Panel;
        if (!opened.open) return;

        const { layers, legend } = this.elems;
        for (const panel of [layers, legend]) {
            if (panel !== opened) panel.open = false;
        }
    };
}

customElements.define(PanelExample.tagName, PanelExample);

export { PanelExample };
