import '../../shared/map-demo.css';
import './sized.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';

/** The indicator with another label, another icon and a bigger card. */
class LoadingIndicatorSizedExample extends WebComponent {
    static readonly tagName: string = 'loading-indicator-sized-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-sized-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/sized.ts';

    html(): string {
        const { tagName: indicator } = LoadingIndicator;

        return `
            ${seeFiles(LoadingIndicatorSizedExample.examplePath)}
            <div class="map-demo">
                <!-- Another label, another icon and a bigger card: \`label\`
                     is what it says and \`--loading-indicator-size\` how big
                     the card is (see sized.css). (\`fa-bounce\` is an icon that
                     moves without turning.) -->
                <${indicator}
                    class="map-demo-middle"
                    label="Loading layers"
                    icon="fa-solid fa-layer-group fa-bounce"
                    loading
                ></${indicator}>
            </div>
        `;
    }
}

customElements.define(
    LoadingIndicatorSizedExample.tagName,
    LoadingIndicatorSizedExample
);

export { LoadingIndicatorSizedExample };
