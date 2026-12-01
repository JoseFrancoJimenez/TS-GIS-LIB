import '../../shared/map-demo.css';
import './sized.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';

interface LoadingIndicatorSizedExampleElements extends ElemsRecord {
    indicator: LoadingIndicator;
    loading: Switch;
}

/** The indicator with another label, another icon and a bigger card. */
class LoadingIndicatorSizedExample extends WebComponent<LoadingIndicatorSizedExampleElements> {
    static readonly tagName: string = 'loading-indicator-sized-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-sized-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/sized.ts';

    /** Whoever knows when something loads sets `loading`: here, the switch. */
    afterRender(): void {
        this.elems.loading.addEventListener('change', this.#onLoadingChange);
    }

    html(): string {
        const { tagName: indicator } = LoadingIndicator;
        const { tagName: toggle } = Switch;

        return `
            ${seeFiles(LoadingIndicatorSizedExample.examplePath)}
            <div class="map-demo">
                <!-- The switch is a control over the map: it sets \`loading\`
                     on the indicator. -->
                <${toggle}
                    class="map-demo-corner"
                    title="Loading"
                    checked
                    data-elem="loading"
                ></${toggle}>
                <!-- Another label, another icon and a bigger card: \`label\`
                     is what it says and \`--loading-indicator-size\` how big
                     the card is (see sized.css). (\`fa-bounce\` is an icon that
                     moves without turning.) -->
                <${indicator}
                    class="map-demo-middle"
                    data-elem="indicator"
                    label="Loading layers"
                    icon="fa-solid fa-layer-group fa-bounce"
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
    LoadingIndicatorSizedExample.tagName,
    LoadingIndicatorSizedExample
);

export { LoadingIndicatorSizedExample };
