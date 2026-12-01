import '../../shared/layout.css';
import { LoadingIndicatorBasicExample } from './basic';
import { LoadingIndicatorIconEndExample } from './icon-end';
import { LoadingIndicatorIconStartExample } from './icon-start';
import { LoadingIndicatorIconTopExample } from './icon-top';
import { LoadingIndicatorSizedExample } from './sized';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Five indicators, each a web component of its own in a box that stands in for
 * the map, with the switch that says whether something is loading. An
 * indicator does not place itself: over a map it is centered with CSS, against
 * the middle of the map and moved back by half of its own size
 * (`map-demo-middle`).
 */
class LoadingIndicatorExample extends WebComponent {
    static readonly tagName: string = 'loading-indicator-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'loading-indicator-example',
    ];
    static readonly title: string = 'Loading indicator';
    static readonly sourcePath: string =
        'src/ui/loadingIndicator/loading-indicator.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/loading-indicator/loading-indicator.ts';
    static readonly description: string =
        'A card with an icon and a label that fades in while something loads. Each one has its own icon; the first three have it above or below the label, and the last two beside it. Each box has a switch, in its corner, that sets `loading` on its indicator. The indicator does not place itself: the page centers each one in its box, which stands in for the map. Drag the corner of a box to resize it.';

    html(): string {
        const { tagName: basic } = LoadingIndicatorBasicExample;
        const { tagName: sized } = LoadingIndicatorSizedExample;
        const { tagName: iconTop } = LoadingIndicatorIconTopExample;
        const { tagName: iconStart } = LoadingIndicatorIconStartExample;
        const { tagName: iconEnd } = LoadingIndicatorIconEndExample;

        return `
            <div class="row row-start">
                <${basic}></${basic}>
                <${sized}></${sized}>
                <${iconTop}></${iconTop}>
                <${iconStart}></${iconStart}>
                <${iconEnd}></${iconEnd}>
            </div>
        `;
    }
}

customElements.define(LoadingIndicatorExample.tagName, LoadingIndicatorExample);

export { LoadingIndicatorExample };
