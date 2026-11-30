import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';

/** The indicator with its icon at the start of the label. */
class LoadingIndicatorIconStartExample extends WebComponent {
    static readonly tagName: string = 'loading-indicator-icon-start-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-icon-start-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/icon-start.ts';

    html(): string {
        const { tagName: indicator } = LoadingIndicator;

        return `
            ${seeFiles(LoadingIndicatorIconStartExample.examplePath)}
            <div class="map-demo">
                <!-- At the start of the label: side by side, and the card is
                     as big as what it holds, not a square. -->
                <${indicator}
                    class="map-demo-middle"
                    label="Saving"
                    icon="fa-solid fa-gear fa-spin"
                    icon-position="start"
                    loading
                ></${indicator}>
            </div>
        `;
    }
}

customElements.define(
    LoadingIndicatorIconStartExample.tagName,
    LoadingIndicatorIconStartExample
);

export { LoadingIndicatorIconStartExample };
