import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';

/** The indicator with its icon above the label. */
class LoadingIndicatorIconTopExample extends WebComponent {
    static readonly tagName: string = 'loading-indicator-icon-top-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-icon-top-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/icon-top.ts';

    html(): string {
        const { tagName: indicator } = LoadingIndicator;

        return `
            ${seeFiles(LoadingIndicatorIconTopExample.examplePath)}
            <div class="map-demo">
                <!-- Above the label: \`icon-position\` is \`bottom\` (the
                     default), \`top\`, \`start\` or \`end\`. -->
                <${indicator}
                    class="map-demo-middle"
                    label="Syncing"
                    icon="fa-solid fa-circle-notch fa-spin"
                    icon-position="top"
                    loading
                ></${indicator}>
            </div>
        `;
    }
}

customElements.define(
    LoadingIndicatorIconTopExample.tagName,
    LoadingIndicatorIconTopExample
);

export { LoadingIndicatorIconTopExample };
