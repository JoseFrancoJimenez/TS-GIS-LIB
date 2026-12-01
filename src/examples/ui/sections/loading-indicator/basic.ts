import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';

interface LoadingIndicatorBasicExampleElements extends ElemsRecord {
    indicator: LoadingIndicator;
    loading: Switch;
}

/**
 * The indicator with an icon of its own and nothing else: the label and the
 * place of the icon are the default ones.
 */
class LoadingIndicatorBasicExample extends WebComponent<LoadingIndicatorBasicExampleElements> {
    static readonly tagName: string = 'loading-indicator-basic-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-basic-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/basic.ts';

    /** Whoever knows when something loads sets `loading`: here, the switch. */
    afterRender(): void {
        this.elems.loading.addEventListener('change', this.#onLoadingChange);
    }

    html(): string {
        const { tagName: indicator } = LoadingIndicator;
        const { tagName: toggle } = Switch;

        return `
            ${seeFiles(LoadingIndicatorBasicExample.examplePath)}
            <div class="map-demo">
                <!-- The switch is a control over the map: it sets \`loading\`
                     on the indicator. -->
                <${toggle}
                    class="map-demo-corner"
                    title="Loading"
                    checked
                    data-elem="loading"
                ></${toggle}>
                <!-- \`loading\` is the state: without it the card is faded
                     out. \`icon\` is a list of classes, as in the button (here
                     Font Awesome: \`fa-spin-pulse\` turns it in steps). Without
                     \`icon\` the card has a round spinner of its own. The label
                     is "Loading" unless \`label\` says otherwise, and the icon
                     goes below it unless \`icon-position\` says otherwise. -->
                <${indicator}
                    class="map-demo-middle"
                    data-elem="indicator"
                    icon="fa-solid fa-spinner fa-spin-pulse"
                    loading
                ></${indicator}>
            </div>
        `;
    }

    /** The switch sets `loading` on the indicator of its box. */
    #onLoadingChange = (): void => {
        const { indicator, loading } = this.elems;
        indicator.loading = loading.checked;
    };
}

customElements.define(
    LoadingIndicatorBasicExample.tagName,
    LoadingIndicatorBasicExample
);

export { LoadingIndicatorBasicExample };
