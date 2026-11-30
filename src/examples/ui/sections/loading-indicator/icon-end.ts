import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';

/** The indicator with its icon at the end of the label. */
class LoadingIndicatorIconEndExample extends WebComponent {
    static readonly tagName: string = 'loading-indicator-icon-end-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-icon-end-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/icon-end.ts';

    html(): string {
        const { tagName: indicator } = LoadingIndicator;

        return `
            ${seeFiles(LoadingIndicatorIconEndExample.examplePath)}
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
                ></${indicator}>
            </div>
        `;
    }
}

customElements.define(
    LoadingIndicatorIconEndExample.tagName,
    LoadingIndicatorIconEndExample
);

export { LoadingIndicatorIconEndExample };
