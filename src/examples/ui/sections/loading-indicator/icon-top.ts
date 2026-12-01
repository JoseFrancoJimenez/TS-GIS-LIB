import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';

interface LoadingIndicatorIconTopExampleElements extends ElemsRecord {
    indicator: LoadingIndicator;
    loading: Switch;
}

/** The indicator with its icon above the label. */
class LoadingIndicatorIconTopExample extends WebComponent<LoadingIndicatorIconTopExampleElements> {
    static readonly tagName: string = 'loading-indicator-icon-top-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-icon-top-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/icon-top.ts';

    /** Whoever knows when something loads sets `loading`: here, the switch. */
    afterRender(): void {
        this.elems.loading.addEventListener('change', this.#onLoadingChange);
    }

    html(): string {
        const { tagName: indicator } = LoadingIndicator;
        const { tagName: toggle } = Switch;

        return `
            ${seeFiles(LoadingIndicatorIconTopExample.examplePath)}
            <div class="map-demo">
                <!-- The switch is a control over the map: it sets \`loading\`
                     on the indicator. -->
                <${toggle}
                    class="map-demo-corner"
                    title="Loading"
                    checked
                    data-elem="loading"
                ></${toggle}>
                <!-- Above the label: \`icon-position\` is \`bottom\` (the
                     default), \`top\`, \`start\` or \`end\`. -->
                <${indicator}
                    class="map-demo-middle"
                    data-elem="indicator"
                    label="Syncing"
                    icon="fa-solid fa-circle-notch fa-spin"
                    icon-position="top"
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
    LoadingIndicatorIconTopExample.tagName,
    LoadingIndicatorIconTopExample
);

export { LoadingIndicatorIconTopExample };
