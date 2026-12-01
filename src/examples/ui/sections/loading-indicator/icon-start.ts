import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';

interface LoadingIndicatorIconStartExampleElements extends ElemsRecord {
    indicator: LoadingIndicator;
    loading: Switch;
}

/** The indicator with its icon at the start of the label. */
class LoadingIndicatorIconStartExample extends WebComponent<LoadingIndicatorIconStartExampleElements> {
    static readonly tagName: string = 'loading-indicator-icon-start-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-icon-start-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/icon-start.ts';

    /** Whoever knows when something loads sets `loading`: here, the switch. */
    afterRender(): void {
        this.elems.loading.addEventListener('change', this.#onLoadingChange);
    }

    html(): string {
        const { tagName: indicator } = LoadingIndicator;
        const { tagName: toggle } = Switch;

        return `
            ${seeFiles(LoadingIndicatorIconStartExample.examplePath)}
            <div class="map-demo">
                <!-- The switch is a control over the map: it sets \`loading\`
                     on the indicator. -->
                <${toggle}
                    class="map-demo-corner"
                    title="Loading"
                    checked
                    data-elem="loading"
                ></${toggle}>
                <!-- At the start of the label: side by side, and the card is
                     as big as what it holds, not a square. -->
                <${indicator}
                    class="map-demo-middle"
                    data-elem="indicator"
                    label="Saving"
                    icon="fa-solid fa-gear fa-spin"
                    icon-position="start"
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
    LoadingIndicatorIconStartExample.tagName,
    LoadingIndicatorIconStartExample
);

export { LoadingIndicatorIconStartExample };
