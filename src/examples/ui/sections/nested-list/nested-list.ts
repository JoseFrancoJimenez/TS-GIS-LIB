import '../../shared/pair.css';
import { NestedListFlatExample } from './flat';
import { NestedListGroupedExample } from './grouped';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Two nested lists: groups at two depths, drawn by the page, with the buttons
 * that change them; and a plain list, with no groups, whose leaves have no
 * label. Each one is a web component of its own, put in the markup here.
 */
class NestedListExample extends WebComponent {
    static readonly tagName: string = 'nested-list-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'nested-list-example',
    ];
    static readonly title: string = 'Nested list';
    static readonly sourcePath: string = 'src/ui/nestedList/nested-list.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/nested-list/nested-list.ts';
    static readonly description: string =
        'A list of items, some of which are groups that hold other items and open and close. The list knows nothing about what the items are: the page says what goes after each label. In the first one the page draws the kind of layer after each leaf and the number of items next to each group, and it starts with the first group expanded. Tab reaches the button of a group, Enter or Space press it. The list tells the page when the user opens or closes a group, but not when the page does it. The page can also reorder it, with move: the buttons under the list move Metro and Rivers, and put everything back. The second one has no groups: it is a plain list, and its leaves have no label, because the page draws the whole row.';

    html(): string {
        const { tagName: grouped } = NestedListGroupedExample;
        const { tagName: flat } = NestedListFlatExample;

        return `
            <div class="pair">
                <div>
                    <small>Groups, at two depths, drawn by the page.</small>
                    <${grouped}></${grouped}>
                </div>

                <div>
                    <small>No groups: a plain list.</small>
                    <${flat}></${flat}>
                </div>
            </div>
        `;
    }
}

customElements.define(NestedListExample.tagName, NestedListExample);

export { NestedListExample };
