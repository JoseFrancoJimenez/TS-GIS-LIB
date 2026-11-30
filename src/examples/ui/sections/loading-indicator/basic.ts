import '../../shared/map-demo.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';

/**
 * The indicator with an icon of its own and nothing else: the label and the
 * place of the icon are the default ones.
 */
class LoadingIndicatorBasicExample extends WebComponent {
    static readonly tagName: string = 'loading-indicator-basic-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-basic-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/basic.ts';

    html(): string {
        const { tagName: indicator } = LoadingIndicator;

        return `
            ${seeFiles(LoadingIndicatorBasicExample.examplePath)}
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
                ></${indicator}>
            </div>
        `;
    }
}

customElements.define(
    LoadingIndicatorBasicExample.tagName,
    LoadingIndicatorBasicExample
);

export { LoadingIndicatorBasicExample };
