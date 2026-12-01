import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';

interface LoadingIndicatorIconEndExampleElements extends ElemsRecord {
    indicator: LoadingIndicator;
    loading: Switch;
}

/** The indicator with its icon at the end of the label. */
class LoadingIndicatorIconEndExample extends WebComponent<LoadingIndicatorIconEndExampleElements> {
    static readonly tagName: string = 'loading-indicator-icon-end-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-icon-end-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/icon-end.ts';

    /** Whoever knows when something loads sets `loading`: here, the switch. */
    afterRender(): void {
        this.elems.loading.addEventListener('change', this.#onLoadingChange);
    }

    html(): string {
        const { tagName: indicator } = LoadingIndicator;
        const { tagName: toggle } = Switch;

        return `
            ${seeFiles(LoadingIndicatorIconEndExample.examplePath)}
            <div class="map-demo">
                <!-- The switch is a control over the map: it sets \`loading\`
                     on the indicator. -->
                <${toggle}
                    class="map-demo-corner"
                    title="Loading"
                    checked
                    data-elem="loading"
                ></${toggle}>
                <!-- At the end of the label: side by side too, with the icon
                     after the text. \`start\` and \`end\` follow the direction
                     of the text, so in a right-to-left page they swap sides. -->
                <${indicator}
                    class="map-demo-middle"
                    data-elem="indicator"
                    label="Downloading"
                    icon="fa-solid fa-cloud-arrow-down fa-fade"
                    icon-position="end"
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
    LoadingIndicatorIconEndExample.tagName,
    LoadingIndicatorIconEndExample
);

export { LoadingIndicatorIconEndExample };
