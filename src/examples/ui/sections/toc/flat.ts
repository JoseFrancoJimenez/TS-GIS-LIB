import '../../shared/demo.css';
import './toc.css';
import { seeFiles } from '../../shared';
import { FLAT_LAYERS } from './toc.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Toc } from '@/widgets/toc';

interface TocFlatExampleElements extends ElemsRecord {
    toc: Toc;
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

    /**
     * The texts of the two buttons are properties, as they are in every
     * component.
     */
    afterRender(): void {
        const { toc } = this.elems;

        toc.moveUpLabel = 'Subir';
        toc.moveDownLabel = 'Bajar';
        toc.items = FLAT_LAYERS;
    }

    html(): string {
        const { tagName: toc } = Toc;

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
