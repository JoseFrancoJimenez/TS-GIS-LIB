import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { FLAT_ITEMS } from './nested-list.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { NestedList } from '@/ui/nestedList';
import type { NestedListLeaf } from '@/ui/nestedList';
import { Switch } from '@/ui/switch';

interface NestedListFlatExampleElements extends ElemsRecord {
    list: NestedList;
}

/**
 * A plain list, with no groups. Its leaves have no label, so the page draws the
 * whole row. The list is in the markup; the items and how they are drawn are
 * set in `afterRender()`.
 */
class NestedListFlatExample extends WebComponent<NestedListFlatExampleElements> {
    static readonly tagName: string = 'nested-list-flat-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'nested-list-flat-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/nested-list/flat.ts';

    afterRender(): void {
        const { list } = this.elems;

        list.items = FLAT_ITEMS;
        list.renderLeaf = this.#renderLeaf;
    }

    html(): string {
        const { tagName: list } = NestedList;

        return `
            ${seeFiles(NestedListFlatExample.examplePath)}
            <div class="demo">
                <${list} data-elem="list"></${list}>
            </div>
        `;
    }

    #renderLeaf = (leaf: NestedListLeaf): Switch => {
        const visible = new Switch();
        visible.text = leaf.id[0].toUpperCase() + leaf.id.slice(1);
        return visible;
    };
}

customElements.define(NestedListFlatExample.tagName, NestedListFlatExample);

export { NestedListFlatExample };
