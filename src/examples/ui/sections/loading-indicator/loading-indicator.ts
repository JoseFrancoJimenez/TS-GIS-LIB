import '../../shared/layout.css';
import { LoadingIndicatorBasicExample } from './basic';
import { LoadingIndicatorIconEndExample } from './icon-end';
import { LoadingIndicatorIconStartExample } from './icon-start';
import { LoadingIndicatorIconTopExample } from './icon-top';
import { LoadingIndicatorSizedExample } from './sized';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { LoadingIndicator } from '@/ui/loadingIndicator';
import { Switch } from '@/ui/switch';

interface LoadingIndicatorExampleElements extends ElemsRecord {
    loading: Switch;
}

/**
 * Five indicators, each a web component of its own in a box that stands in for
 * the map, and the switch that says whether something is loading. An indicator
 * does not place itself: over a map it is centered with CSS, against the middle
 * of the map and moved back by half of its own size (`map-demo-middle`).
 */
class LoadingIndicatorExample extends WebComponent<LoadingIndicatorExampleElements> {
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
        'A card with an icon and a label that fades in while something loads. Each one has its own icon; the first three have it above or below the label, and the last two beside it. The switch sets `loading` on all of them. The indicator does not place itself: the page centers each one in its box, which stands in for the map. Drag the corner of a box to resize it.';

    /** Whoever knows when something loads sets `loading`: here, a switch. */
    afterRender(): void {
        this.elems.loading.addEventListener('change', this.#onLoadingChange);
    }

    html(): string {
        const { tagName: basic } = LoadingIndicatorBasicExample;
        const { tagName: sized } = LoadingIndicatorSizedExample;
        const { tagName: iconTop } = LoadingIndicatorIconTopExample;
        const { tagName: iconStart } = LoadingIndicatorIconStartExample;
        const { tagName: iconEnd } = LoadingIndicatorIconEndExample;
        const { tagName: toggle } = Switch;

        return `
            <div class="row row-start">
                <${basic}></${basic}>
                <${sized}></${sized}>
                <${iconTop}></${iconTop}>
                <${iconStart}></${iconStart}>
                <${iconEnd}></${iconEnd}>
            </div>

            <div class="row">
                <${toggle} text="Loading" checked data-elem="loading"></${toggle}>
            </div>
        `;
    }

    /** The switch sets `loading` on all the indicators. */
    #onLoadingChange = (): void => {
        const { loading } = this.elems;

        const indicators = this.querySelectorAll<LoadingIndicator>(
            LoadingIndicator.tagName
        );
        for (const indicator of indicators) {
            indicator.loading = loading.checked;
        }
    };
}

customElements.define(LoadingIndicatorExample.tagName, LoadingIndicatorExample);

export { LoadingIndicatorExample };
