import '../../shared/demo.css';
import './toc.css';
import { seeFiles } from '../../shared';
import { FLAT_LAYERS } from './toc.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { GisToc } from '@/widgets/gisToc';

interface TocFlatExampleElements extends ElemsRecord {
    toc: GisToc;
}

/**
 * A plain list of layers, with no groups, in Spanish, with a layer that cannot
 * be changed. The toc is in the markup; the items are set in `afterRender()`.
 */
class TocFlatExample extends WebComponent<TocFlatExampleElements> {
    static readonly tagName: string = 'toc-flat-example';
    static readonly rootClass: RootClasses = ['ui-example', 'toc-flat-example'];
    static readonly examplePath: string =
        'src/examples/ui/sections/toc/flat.ts';

    afterRender(): void {
        this.elems.toc.items = FLAT_LAYERS;
    }

    html(): string {
        const { tagName: toc } = GisToc;

        return `
            ${seeFiles(TocFlatExample.examplePath)}
            <div class="demo toc-demo">
                <${toc} data-elem="toc"></${toc}>
            </div>
        `;
    }
}

customElements.define(TocFlatExample.tagName, TocFlatExample);

export { TocFlatExample };
