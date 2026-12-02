import '../../shared/demo.css';
import '../../shared/layout.css';
import { seeFiles } from '../../shared';
import { ITEMS, KINDS } from './nested-list.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { NestedList } from '@/ui/nestedList';
import type {
    NestedListExpandChangeDetail,
    NestedListGroup,
    NestedListLeaf,
} from '@/ui/nestedList';

interface NestedListGroupedExampleElements extends ElemsRecord {
    list: NestedList;
    expandAll: Button;
    collapseAll: Button;
    moveMetro: Button;
    moveRivers: Button;
    restore: Button;
    note: HTMLElement;
}

/**
 * Groups at two depths, drawn by the page, with the buttons that change them.
 * The list and the buttons are in the markup; the items and how they are drawn
 * are set in `afterRender()`.
 */
class NestedListGroupedExample extends WebComponent<NestedListGroupedExampleElements> {
    static readonly tagName: string = 'nested-list-grouped-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'nested-list-grouped-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/nested-list/grouped.ts';

    afterRender(): void {
        const { list, expandAll, collapseAll } = this.elems;
        const { moveMetro, moveRivers, restore } = this.elems;

        list.items = ITEMS;
        list.renderLeaf = this.#renderLeaf;
        list.renderGroup = this.#renderGroup;

        // Groups start collapsed. This one starts expanded.
        list.expand('transport');

        list.addEventListener('expandchange', this.#onExpandChange);
        expandAll.addEventListener('click', this.#onExpandAllClick);
        collapseAll.addEventListener('click', this.#onCollapseAllClick);
        moveMetro.addEventListener('click', this.#onMoveMetroClick);
        moveRivers.addEventListener('click', this.#onMoveRiversClick);
        restore.addEventListener('click', this.#onRestoreClick);
    }

    html(): string {
        const { tagName: list } = NestedList;
        const { tagName: button } = Button;

        return `
            ${seeFiles(NestedListGroupedExample.examplePath)}
            <div class="demo">
                <${list} data-elem="list"></${list}>

                <!-- The page changes the state with \`expand\`, \`collapse\`,
                     \`expandAll\` and \`expandedIds\`: none of them dispatches
                     an event. -->
                <div class="row">
                    <${button} text="Expand all" data-elem="expandAll"></${button}>
                    <${button} text="Collapse all" data-elem="collapseAll"></${button}>
                </div>

                <!-- The page reorders the list with \`move\`: the group the
                     item goes in (\`null\` is the top of the list) and where
                     it ends up among its new siblings. The list gives the
                     user no way to do it: a page that has one calls
                     \`move\`, as the GisToc widget does. \`move\` keeps the rows
                     (and the focus), keeps the groups as they are expanded
                     or collapsed, and dispatches nothing. It says whether
                     anything changed, and \`locate\` says where an item is.
                     Giving the list its items again puts everything back
                     where it was (what is expanded stays expanded). -->
                <div class="row">
                    <${button} text="Metro to the top" data-elem="moveMetro"></${button}>
                    <${button} text="Rivers into Transport" data-elem="moveRivers"></${button}>
                    <${button} text="Restore the order" data-elem="restore"></${button}>
                </div>

                <small data-elem="note">The page expanded Transport: nothing was dispatched.</small>
            </div>
        `;
    }

    /**
     * What goes after the label of a leaf: here, the kind of layer. A node is
     * put in the row as it is; a string is shown as text, like the group's
     * below.
     */
    #renderLeaf = (leaf: NestedListLeaf): HTMLElement => {
        const kind = document.createElement('small');
        kind.className = 'demo-detail';
        kind.textContent = KINDS[leaf.id];
        return kind;
    };

    /** What goes next to the button of a group: the number of its items. */
    #renderGroup = (group: NestedListGroup): string =>
        `(${group.children.length})`;

    #onExpandChange = (event: Event): void => {
        const { id, expanded } = (
            event as CustomEvent<NestedListExpandChangeDetail>
        ).detail;
        this.elems.note.textContent = `expandchange: ${id} ${expanded ? 'expanded' : 'collapsed'}`;
    };

    #onExpandAllClick = (): void => {
        this.elems.list.expandAll();
    };

    #onCollapseAllClick = (): void => {
        this.elems.list.expandedIds = [];
    };

    #onMoveMetroClick = (): void => {
        const { list, note } = this.elems;

        const moved = list.move('metro', { parentId: null, index: 0 });
        note.textContent = moved
            ? `Metro is now at ${JSON.stringify(list.locate('metro'))}`
            : 'Metro is already there: nothing changed.';
    };

    #onMoveRiversClick = (): void => {
        const { list, note } = this.elems;

        const moved = list.move('rivers', {
            parentId: 'transport',
            index: 0,
        });
        note.textContent = moved
            ? `Rivers is now at ${JSON.stringify(list.locate('rivers'))}`
            : 'Rivers is already there: nothing changed.';
    };

    #onRestoreClick = (): void => {
        const { list, note } = this.elems;

        list.items = ITEMS;
        note.textContent = 'The page gave the list its items again.';
    };
}

customElements.define(
    NestedListGroupedExample.tagName,
    NestedListGroupedExample
);

export { NestedListGroupedExample };
