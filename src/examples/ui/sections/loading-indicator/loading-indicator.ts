import '../../shared/layout.css';
import '../../shared/map-demo.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';

interface LoadingIndicatorExampleElements extends ElemsRecord {
    plain: LoadingIndicator;
    layers: LoadingIndicator;
    syncing: LoadingIndicator;
    saving: LoadingIndicator;
    downloading: LoadingIndicator;
    loading: Switch;
}

/**
 * Five indicators, each in a box that stands in for the map, and the switch
 * that says whether something is loading. The indicators are in the markup,
 * with their attributes: `loading`, `label`, `icon` and `icon-position`.
 */
class LoadingIndicatorExample extends WebComponent<LoadingIndicatorExampleElements> {
    static readonly tagName: string = 'loading-indicator-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Loading indicator';
    static readonly sourcePath: string =
        'src/ui/loadingIndicator/loading-indicator.ts';
    static readonly description: string =
        'A card with an icon and a label that fades in while something loads. Each one has its own icon; the first three have it above or below the label, and the last two beside it. The switch sets `loading` on all of them. The indicator does not place itself: the page centers each one in its box, which stands in for the map. Drag the corner of a box to resize it.';

    /** Whoever knows when something loads sets `loading`: here, a switch. */
    afterRender(): void {
        this.elems.loading.addEventListener('change', this.#onLoadingChange);
    }

    html(): string {
        const { tagName: indicator } = LoadingIndicator;
        const { tagName: toggle } = Switch;

        // An indicator does not place itself: over a map it is centered with
        // CSS, against the middle of the map and moved back by half of its own
        // size (`map-demo-middle`).
        return `
            <div class="row row-start">
                <div class="map-demo">
                    <!-- \`loading\` is the state: without it the card is faded
                         out. \`icon\` is a list of classes, as in the button (here
                         Font Awesome: \`fa-spin-pulse\` turns it in steps). Without
                         \`icon\` the card has a round spinner of its own. The label
                         is "Loading" unless \`label\` says otherwise, and the icon
                         goes below it unless \`icon-position\` says otherwise. -->
                    <${indicator}
                        class="map-demo-middle"
                        icon="fa-solid fa-spinner fa-spin-pulse"
                        loading
                        data-elem="plain"
                    ></${indicator}>
                </div>

                <div class="map-demo">
                    <!-- Another label, another icon and a bigger card: \`label\`
                         is what it says and \`--loading-indicator-size\` how big
                         the card is. (\`fa-bounce\` is an icon that moves without
                         turning.) -->
                    <${indicator}
                        class="map-demo-middle"
                        label="Loading layers"
                        icon="fa-solid fa-layer-group fa-bounce"
                        style="--loading-indicator-size: 10rem"
                        loading
                        data-elem="layers"
                    ></${indicator}>
                </div>

                <div class="map-demo">
                    <!-- Above the label: \`icon-position\` is \`bottom\` (the
                         default), \`top\`, \`start\` or \`end\`. -->
                    <${indicator}
                        class="map-demo-middle"
                        label="Syncing"
                        icon="fa-solid fa-circle-notch fa-spin"
                        icon-position="top"
                        loading
                        data-elem="syncing"
                    ></${indicator}>
                </div>

                <div class="map-demo">
                    <!-- At the start of the label: side by side, and the card is
                         as big as what it holds, not a square. -->
                    <${indicator}
                        class="map-demo-middle"
                        label="Saving"
                        icon="fa-solid fa-gear fa-spin"
                        icon-position="start"
                        loading
                        data-elem="saving"
                    ></${indicator}>
                </div>

                <div class="map-demo">
                    <!-- At the end of the label: side by side too, with the icon
                         after the text. \`start\` and \`end\` follow the direction
                         of the text, so in a right-to-left page they swap sides. -->
                    <${indicator}
                        class="map-demo-middle"
                        label="Downloading"
                        icon="fa-solid fa-cloud-arrow-down fa-fade"
                        icon-position="end"
                        loading
                        data-elem="downloading"
                    ></${indicator}>
                </div>
            </div>

            <div class="row">
                <${toggle} text="Loading" checked data-elem="loading"></${toggle}>
            </div>
        `;
    }

    /** The switch sets `loading` on all the indicators. */
    #onLoadingChange = (): void => {
        const { plain, layers, syncing, saving, downloading, loading } =
            this.elems;

        for (const indicator of [plain, layers, syncing, saving, downloading]) {
            indicator.loading = loading.checked;
        }
    };
}

customElements.define(LoadingIndicatorExample.tagName, LoadingIndicatorExample);

export { LoadingIndicatorExample };
