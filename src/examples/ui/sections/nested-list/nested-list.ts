import '../../shared/layout.css';
import './nested-list.css';
import { Button } from '@/ui/buttons';
import { NestedList } from '@/ui/nestedList';
import type {
    NestedListExpandChangeDetail,
    NestedListItem,
} from '@/ui/nestedList';
import { Switch } from '@/ui/switch';
import { captioned, pair } from '../../shared/pair';
import type { ExampleSection } from '../section.types';

export const nestedListSection: ExampleSection = {
    id: 'nested-list',
    title: 'Nested list',
    sourcePath: 'src/ui/nestedList/nested-list.ts',
    description:
        'A list of items, some of which are groups that hold other items and open and close. The list knows nothing about what the items are: the page says what goes after each label. In the first one the page draws the kind of layer after each leaf and the number of items next to each group, and it starts with the first group expanded. Tab reaches the button of a group, Enter or Space press it. The list tells the page when the user opens or closes a group, but not when the page does it. The page can also reorder it, with move: the buttons under the list move Metro and Rivers, and put everything back. The second one has no groups: it is a plain list, and its leaves have no label, because the page draws the whole row.',
    render(container) {
        // Groups hold other items, at any depth. A leaf has an `id` and a
        // label that it may leave out; a group has an `id`, a label and its
        // `children`. The `id` is unique among all of them.
        const layers = new NestedList();
        const items: NestedListItem[] = [
            {
                id: 'transport',
                label: 'Transport',
                children: [
                    { id: 'roads', label: 'Roads' },
                    {
                        id: 'railways',
                        label: 'Railways',
                        children: [
                            { id: 'metro', label: 'Metro' },
                            { id: 'tram', label: 'Tram' },
                        ],
                    },
                    { id: 'airports', label: 'Airports' },
                ],
            },
            {
                id: 'water',
                label: 'Water',
                children: [
                    { id: 'rivers', label: 'Rivers' },
                    { id: 'lakes', label: 'Lakes' },
                ],
            },
            { id: 'boundaries', label: 'Boundaries' },
        ];
        layers.items = items;

        // What goes after the label of a leaf: here, the kind of layer. A node
        // is put in the row as it is; a string is shown as text, like the
        // group's below. The list gives back the item it was given, and the
        // page looks up what it needs by its `id`.
        const kinds: Record<string, string> = {
            roads: 'Line',
            metro: 'Line',
            tram: 'Line',
            airports: 'Point',
            rivers: 'Line',
            lakes: 'Polygon',
            boundaries: 'Polygon',
        };
        layers.renderLeaf = (leaf) => {
            const kind = document.createElement('small');
            kind.textContent = kinds[leaf.id];
            kind.style.opacity = '0.7';
            return kind;
        };

        // What goes next to the button of a group: the number of its items.
        layers.renderGroup = (group) => `(${group.children.length})`;

        // Groups start collapsed. This one starts expanded.
        layers.expand('transport');

        // The page changes the state with `expand`, `collapse`, `expandAll`
        // and `expandedIds`: none of them dispatches an event.
        const expandAll = new Button();
        expandAll.text = 'Expand all';
        expandAll.addEventListener('click', () => layers.expandAll());

        const collapseAll = new Button();
        collapseAll.text = 'Collapse all';
        collapseAll.addEventListener('click', () => {
            layers.expandedIds = [];
        });

        const note = document.createElement('small');
        note.textContent =
            'The page expanded Transport: nothing was dispatched.';
        layers.addEventListener('expandchange', (event) => {
            const { id, expanded } = (
                event as CustomEvent<NestedListExpandChangeDetail>
            ).detail;
            note.textContent = `expandchange: ${id} ${expanded ? 'expanded' : 'collapsed'}`;
        });

        // The page reorders the list with `move`: the group the item goes in
        // (`null` is the top of the list) and where it ends up among its new
        // siblings. The list gives the user no way to do it: a page that has
        // one calls `move`, as the Toc widget does. `move` keeps the rows (and
        // the focus), keeps the groups as they are expanded or collapsed, and
        // dispatches nothing. It says whether anything changed, and `locate`
        // says where an item is.
        const moveMetro = new Button();
        moveMetro.text = 'Metro to the top';
        moveMetro.addEventListener('click', () => {
            const moved = layers.move('metro', { parentId: null, index: 0 });
            note.textContent = moved
                ? `Metro is now at ${JSON.stringify(layers.locate('metro'))}`
                : 'Metro is already there: nothing changed.';
        });

        const moveRivers = new Button();
        moveRivers.text = 'Rivers into Transport';
        moveRivers.addEventListener('click', () => {
            const moved = layers.move('rivers', {
                parentId: 'transport',
                index: 0,
            });
            note.textContent = moved
                ? `Rivers is now at ${JSON.stringify(layers.locate('rivers'))}`
                : 'Rivers is already there: nothing changed.';
        });

        // Giving the list its items again puts everything back where it was
        // (what is expanded stays expanded).
        const restore = new Button();
        restore.text = 'Restore the order';
        restore.addEventListener('click', () => {
            layers.items = items;
            note.textContent = 'The page gave the list its items again.';
        });

        const buttons = document.createElement('div');
        buttons.className = 'row';
        buttons.append(expandAll, collapseAll);

        const moves = document.createElement('div');
        moves.className = 'row';
        moves.append(moveMetro, moveRivers, restore);

        const layersBox = document.createElement('div');
        layersBox.className = 'nested-list-demo';
        layersBox.append(layers, buttons, moves, note);

        // With no groups it is a plain list. The leaves have no label, so the
        // page draws the whole row.
        const flat = new NestedList();
        flat.items = [{ id: 'roads' }, { id: 'rivers' }, { id: 'buildings' }];
        flat.renderLeaf = (leaf) => {
            const visible = new Switch();
            visible.text = leaf.id[0].toUpperCase() + leaf.id.slice(1);
            return visible;
        };

        const flatBox = document.createElement('div');
        flatBox.className = 'nested-list-demo';
        flatBox.append(flat);

        container.append(
            pair(
                captioned(
                    'Groups, at two depths, drawn by the page.',
                    layersBox
                ),
                captioned('No groups: a plain list.', flatBox)
            )
        );
    },
};
