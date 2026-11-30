// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NestedList } from '@/ui/nestedList/nested-list';
import type { Button } from '@/ui/buttons';
import type {
    NestedListExpandChangeDetail,
    NestedListItem,
} from '@/ui/nestedList';

/** Two groups, one inside the other, and two leaves with no group. */
const items = (): NestedListItem[] => [
    {
        id: 'transport',
        label: 'Transport',
        children: [
            { id: 'roads', label: 'Roads' },
            {
                id: 'rail',
                label: 'Rail',
                children: [{ id: 'metro', label: 'Metro' }],
            },
        ],
    },
    { id: 'water', label: 'Water' },
];

const create = (list: NestedListItem[] = items()): NestedList => {
    const element = new NestedList();
    element.items = list;
    return document.body.appendChild(element);
};

/** The `<li>` of an item. */
const row = (list: NestedList, id: string): HTMLLIElement => {
    const found = list.querySelector<HTMLLIElement>(`li[data-id="${id}"]`);
    if (!found) throw new Error(`No row for ${id}`);
    return found;
};

/** The button that expands and collapses a group. */
const button = (list: NestedList, id: string): Button => {
    const found = row(list, id).querySelector<Button>(
        ':scope > .nested-list__header > .nested-list__disclosure'
    );
    if (!found) throw new Error(`No button for ${id}`);
    return found;
};

/** The list a group holds. */
const childrenOf = (list: NestedList, id: string): HTMLElement => {
    const found = row(list, id).querySelector<HTMLElement>(
        ':scope > .nested-list__children'
    );
    if (!found) throw new Error(`No list for ${id}`);
    return found;
};

/** Listens to `expandchange` and returns what it hears. */
const listen = (list: NestedList): ReturnType<typeof vi.fn> => {
    const heard = vi.fn();
    list.addEventListener('expandchange', (event) =>
        heard((event as CustomEvent<NestedListExpandChangeDetail>).detail)
    );
    return heard;
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('NestedList', () => {
    describe('render', () => {
        it('renders a root list under the host, with its class', () => {
            const list = create([]);

            expect(list.classList.contains('nested-list-component')).toBe(true);
            expect(list.elems.list.localName).toBe('ul');
            expect(list.elems.list.children).toHaveLength(0);
        });

        it('draws the items it was given before it was connected', () => {
            const element = new NestedList();
            element.items = items();
            expect(element.rendered).toBe(false);

            document.body.append(element);

            expect(element.elems.list.children).toHaveLength(2);
            expect(row(element, 'metro')).toBeTruthy();
        });

        it('draws the items it is given after it was connected, and replaces the old ones', () => {
            const list = create();

            list.items = [{ id: 'parks', label: 'Parks' }];

            expect(list.elems.list.children).toHaveLength(1);
            expect(list.querySelector('[data-id="transport"]')).toBeNull();
            expect(row(list, 'parks').textContent).toBe('Parks');
        });

        it('returns the items it was given', () => {
            const given = items();
            const list = create(given);

            expect(list.items).toBe(given);
        });

        it('draws nothing for no items', () => {
            const list = create();

            list.items = [];

            expect(list.elems.list.children).toHaveLength(0);
        });
    });

    describe('leaves', () => {
        it('shows the label of a leaf', () => {
            const list = create();

            const leaf = row(list, 'water');
            expect(leaf.classList.contains('nested-list__leaf')).toBe(true);
            expect(leaf.querySelector('.nested-list__label')?.textContent).toBe(
                'Water'
            );
        });

        it('shows a label as text, never as HTML', () => {
            const list = create([{ id: 'x', label: '<b>bold</b>' }]);

            expect(row(list, 'x').querySelector('b')).toBeNull();
            expect(row(list, 'x').textContent).toBe('<b>bold</b>');
        });

        it('shows no label for a leaf that has none', () => {
            const list = create([{ id: 'x' }]);

            expect(
                row(list, 'x').querySelector('.nested-list__label')
            ).toBeNull();
        });

        it('has no button: a leaf cannot be expanded', () => {
            const list = create();

            expect(row(list, 'water').querySelector('button')).toBeNull();
        });
    });

    describe('renderLeaf', () => {
        it('draws what it returns after the label: a node as it is', () => {
            const list = create();
            const marker = document.createElement('em');
            marker.textContent = 'on';

            list.renderLeaf = (leaf) => (leaf.id === 'water' ? marker : null);

            const leaf = row(list, 'water');
            expect(marker.parentElement?.className).toBe('nested-list__extras');
            expect(marker.parentElement?.parentElement).toBe(leaf);
            expect(leaf.lastElementChild).toBe(marker.parentElement);
            expect(leaf.firstElementChild?.className).toBe(
                'nested-list__label'
            );
        });

        it('draws a string as text, never as HTML', () => {
            const list = create();

            list.renderLeaf = () => '<b>5</b>';

            const extras = row(list, 'water').querySelector(
                '.nested-list__extras'
            );
            expect(extras?.textContent).toBe('<b>5</b>');
            expect(extras?.querySelector('b')).toBeNull();
        });

        it('draws nothing for null and for an empty string', () => {
            const list = create();

            list.renderLeaf = (leaf) => (leaf.id === 'water' ? null : '');

            expect(list.querySelector('.nested-list__extras')).toBeNull();
        });

        it('gives the renderer the item it was given, with its own fields', () => {
            const layer = { id: 'x', label: 'X', visible: true };
            const list = create([layer]);
            const render = vi.fn(() => null);

            list.renderLeaf = render;

            expect(render).toHaveBeenCalledTimes(1);
            expect(render).toHaveBeenCalledWith(layer);
        });

        it('is not called for a group, nor is renderGroup called for a leaf', () => {
            const list = create();
            const leaves: string[] = [];
            const groups: string[] = [];

            list.renderLeaf = (leaf) => {
                leaves.push(leaf.id);
                return null;
            };
            list.renderGroup = (group) => {
                groups.push(group.id);
                return null;
            };

            // Each renderer draws the list again when it is set: count one draw.
            leaves.length = 0;
            groups.length = 0;
            list.items = items();

            expect(leaves.sort()).toEqual(['metro', 'roads', 'water']);
            expect(groups.sort()).toEqual(['rail', 'transport']);
        });

        it('lets a leaf with no label be drawn entirely by the page', () => {
            const list = create([{ id: 'x' }]);

            list.renderLeaf = () => 'whole row';

            expect(row(list, 'x').children).toHaveLength(1);
            expect(row(list, 'x').textContent).toBe('whole row');
        });

        it('draws again when it changes, and removes what the old one drew', () => {
            const list = create();
            list.renderLeaf = () => 'first';

            list.renderLeaf = () => 'second';

            const extras = list.querySelectorAll(
                'li[data-id="water"] > .nested-list__extras'
            );
            expect(extras).toHaveLength(1);
            expect(extras[0].textContent).toBe('second');
        });

        it('draws nothing again when it goes back to null', () => {
            const list = create();
            list.renderLeaf = () => 'text';

            list.renderLeaf = null;

            expect(list.querySelector('.nested-list__extras')).toBeNull();
            expect(list.renderLeaf).toBeNull();
        });

        it('applies to the items that are given after it', () => {
            const list = create([]);
            list.renderLeaf = () => 'extra';

            list.items = items();

            expect(
                row(list, 'water').querySelector('.nested-list__extras')
            ).not.toBeNull();
        });

        it('works when it is set before the list is connected', () => {
            const element = new NestedList();
            element.items = items();
            element.renderLeaf = () => 'extra';

            document.body.append(element);

            expect(
                row(element, 'water').querySelector('.nested-list__extras')
                    ?.textContent
            ).toBe('extra');
        });
    });

    describe('groups', () => {
        it('draws a group with a button that has its label, collapsed', () => {
            const list = create();
            const toggle = button(list, 'transport');

            expect(
                row(list, 'transport').classList.contains('nested-list__group')
            ).toBe(true);
            expect(toggle.elems.control.type).toBe('button');
            expect(toggle.elems.label.textContent).toBe('Transport');
            expect(toggle.getAttribute('aria-expanded')).toBe('false');
            expect(childrenOf(list, 'transport').hidden).toBe(true);
        });

        it('has the button control the list of the group', () => {
            const list = create();
            const controlled = childrenOf(list, 'transport');

            expect(controlled.id).not.toBe('');
            expect(
                button(list, 'transport').getAttribute('aria-controls')
            ).toBe(controlled.id);
        });

        it('gives every list its own id, even in two lists on the page', () => {
            const first = create();
            const second = create();

            const ids = [first, second].flatMap((list) =>
                ['transport', 'rail'].map((id) => childrenOf(list, id).id)
            );
            expect(new Set(ids).size).toBe(4);
        });

        it('hides the arrow from assistive technology', () => {
            const list = create();
            const arrow = button(list, 'transport').querySelector(
                '.nested-list__twisty'
            );

            expect(arrow).toBeTruthy();
            // The button hides its icon, and the arrow is its icon.
            expect(arrow?.closest('[aria-hidden="true"]')).toBeTruthy();
        });

        it('holds its items in its own list, and the nested groups too', () => {
            const list = create();

            expect(
                [...childrenOf(list, 'transport').children].map(
                    (child) => (child as HTMLElement).dataset.id
                )
            ).toEqual(['roads', 'rail']);
            expect(childrenOf(list, 'rail').children).toHaveLength(1);
            expect(row(list, 'metro').parentElement).toBe(
                childrenOf(list, 'rail')
            );
        });

        it('draws a group with no items, as a group', () => {
            const list = create([
                { id: 'empty', label: 'Empty', children: [] },
            ]);

            expect(button(list, 'empty')).toBeTruthy();
            expect(childrenOf(list, 'empty').children).toHaveLength(0);
        });
    });

    describe('renderGroup', () => {
        it('draws what it returns next to the button, not inside it', () => {
            const list = create();
            const count = document.createElement('small');

            list.renderGroup = (group) =>
                group.id === 'transport' ? count : null;

            const toggle = button(list, 'transport');
            expect(toggle.contains(count)).toBe(false);
            expect(count.parentElement?.className).toBe('nested-list__extras');
            expect(count.parentElement?.parentElement).toBe(
                toggle.parentElement
            );
            expect(toggle.parentElement?.className).toBe('nested-list__header');
        });

        it('draws nothing for null, and draws again when it changes', () => {
            const list = create();
            list.renderGroup = () => 'a';
            list.renderGroup = () => null;

            expect(
                list.querySelector('.nested-list__header .nested-list__extras')
            ).toBeNull();
        });

        it('keeps the groups that are expanded when it changes', () => {
            const list = create();
            list.expand('transport');

            list.renderGroup = () => 'extra';

            expect(childrenOf(list, 'transport').hidden).toBe(false);
            expect(
                button(list, 'transport').getAttribute('aria-expanded')
            ).toBe('true');
        });
    });

    describe('what the user does', () => {
        it('expands a group when its button is pressed, and collapses it when pressed again', () => {
            const list = create();

            button(list, 'transport').click();
            expect(childrenOf(list, 'transport').hidden).toBe(false);
            expect(
                button(list, 'transport').getAttribute('aria-expanded')
            ).toBe('true');
            expect(list.expandedIds).toEqual(['transport']);

            button(list, 'transport').click();
            expect(childrenOf(list, 'transport').hidden).toBe(true);
            expect(
                button(list, 'transport').getAttribute('aria-expanded')
            ).toBe('false');
            expect(list.expandedIds).toEqual([]);
        });

        it('expands only that group, not the one inside it', () => {
            const list = create();

            button(list, 'transport').click();

            expect(childrenOf(list, 'rail').hidden).toBe(true);
        });

        it('dispatches a bubbling expandchange with the id and the new state', () => {
            const list = create();
            const heard = listen(list);
            const onBody = vi.fn();
            document.body.addEventListener('expandchange', onBody, {
                once: true,
            });

            button(list, 'transport').click();
            button(list, 'transport').click();

            expect(heard.mock.calls).toEqual([
                [{ id: 'transport', expanded: true }],
                [{ id: 'transport', expanded: false }],
            ]);
            expect(onBody).toHaveBeenCalledTimes(1);
        });

        it('tells which group it was, when there are several', () => {
            const list = create();
            const heard = listen(list);

            button(list, 'transport').click();
            button(list, 'rail').click();

            expect(heard.mock.calls.map(([detail]) => detail.id)).toEqual([
                'transport',
                'rail',
            ]);
        });

        it('keeps the same elements when it toggles: what the page drew stays', () => {
            const list = create();
            const drawn = document.createElement('input');
            list.renderGroup = () => drawn;
            const before = button(list, 'transport');

            before.click();

            expect(button(list, 'transport')).toBe(before);
            expect(drawn.isConnected).toBe(true);
        });

        it('does nothing for a click on what the page drew next to the button', () => {
            const list = create();
            const heard = listen(list);
            const extra = document.createElement('span');
            list.renderGroup = () => extra;

            extra.click();

            expect(heard).not.toHaveBeenCalled();
            expect(list.expandedIds).toEqual([]);
        });
    });

    describe('what the page does', () => {
        it('expands and collapses a group by its id, with no event', () => {
            const list = create();
            const heard = listen(list);

            list.expand('rail');
            expect(childrenOf(list, 'rail').hidden).toBe(false);
            expect(button(list, 'rail').getAttribute('aria-expanded')).toBe(
                'true'
            );

            list.collapse('rail');
            expect(childrenOf(list, 'rail').hidden).toBe(true);
            expect(button(list, 'rail').getAttribute('aria-expanded')).toBe(
                'false'
            );

            expect(heard).not.toHaveBeenCalled();
        });

        it('ignores an id that is not the id of a group', () => {
            const list = create();

            list.expand('water');
            list.expand('nothing');
            list.collapse('nothing');

            expect(list.expandedIds).toEqual([]);
            list.expandAll();
            list.collapse('water');
            expect(list.expandedIds).toEqual(['transport', 'rail']);
        });

        it('expands every group at any depth with expandAll', () => {
            const list = create();

            list.expandAll();

            expect(list.expandedIds).toEqual(['transport', 'rail']);
            expect(childrenOf(list, 'transport').hidden).toBe(false);
            expect(childrenOf(list, 'rail').hidden).toBe(false);
        });

        it('says which groups are expanded, in document order', () => {
            const list = create();

            list.expand('rail');
            list.expand('transport');

            expect(list.expandedIds).toEqual(['transport', 'rail']);
        });

        it('sets which groups are expanded, and collapses the others', () => {
            const list = create();
            list.expandAll();

            list.expandedIds = ['rail'];

            expect(list.expandedIds).toEqual(['rail']);
            expect(childrenOf(list, 'transport').hidden).toBe(true);
            expect(childrenOf(list, 'rail').hidden).toBe(false);
        });

        it('collapses all of them when it is set to an empty list', () => {
            const list = create();
            list.expandAll();

            list.expandedIds = [];

            expect(list.expandedIds).toEqual([]);
            expect(childrenOf(list, 'transport').hidden).toBe(true);
        });

        it('ignores ids that are not groups when it sets them', () => {
            const list = create();

            list.expandedIds = ['water', 'nothing', 'transport'];

            expect(list.expandedIds).toEqual(['transport']);
        });

        it('does not remember an id that was not a group, for when it becomes one', () => {
            const list = create();

            list.expandedIds = ['parks'];
            list.items = [
                ...items(),
                { id: 'parks', label: 'Parks', children: [{ id: 'park' }] },
            ];

            expect(list.expandedIds).toEqual([]);
            expect(childrenOf(list, 'parks').hidden).toBe(true);
        });

        it('keeps the same elements when it expands: it does not draw again', () => {
            const list = create();
            const before = row(list, 'transport');

            list.expand('transport');
            list.expandAll();
            list.expandedIds = [];

            expect(row(list, 'transport')).toBe(before);
        });

        it('keeps the expanded groups for the items that are given later', () => {
            const element = new NestedList();
            element.items = items();
            element.expand('transport');

            document.body.append(element);

            expect(childrenOf(element, 'transport').hidden).toBe(false);
            expect(
                button(element, 'transport').getAttribute('aria-expanded')
            ).toBe('true');
        });

        it('cannot expand a group before it has the items: it is ignored', () => {
            const list = create([]);

            list.expand('transport');
            list.items = items();

            expect(list.expandedIds).toEqual([]);
        });
    });

    describe('when the items change', () => {
        it('keeps the groups that are still there as they were', () => {
            const list = create();
            list.expand('rail');
            list.expand('transport');
            list.collapse('transport');

            list.items = items();

            expect(list.expandedIds).toEqual(['rail']);
            expect(childrenOf(list, 'rail').hidden).toBe(false);
            expect(childrenOf(list, 'transport').hidden).toBe(true);
        });

        it('forgets a group that is gone: it is collapsed if it comes back', () => {
            const list = create();
            list.expandAll();

            list.items = [{ id: 'water', label: 'Water' }];
            expect(list.expandedIds).toEqual([]);

            list.items = items();
            expect(list.expandedIds).toEqual([]);
            expect(childrenOf(list, 'transport').hidden).toBe(true);
        });

        it('starts a new group collapsed', () => {
            const list = create();
            list.expandAll();

            list.items = [
                ...items(),
                { id: 'parks', label: 'Parks', children: [{ id: 'park' }] },
            ];

            expect(list.expandedIds).toEqual(['transport', 'rail']);
            expect(childrenOf(list, 'parks').hidden).toBe(true);
        });

        it('keeps a group expanded when it moves to another place', () => {
            const list = create();
            list.expand('rail');

            list.items = [
                {
                    id: 'rail',
                    label: 'Rail',
                    children: [{ id: 'metro', label: 'Metro' }],
                },
            ];

            expect(childrenOf(list, 'rail').hidden).toBe(false);
        });
    });
    describe('locate', () => {
        it('says where an item is: the group it is in and its position there', () => {
            const list = create();

            expect(list.locate('transport')).toEqual({
                parentId: null,
                index: 0,
            });
            expect(list.locate('water')).toEqual({ parentId: null, index: 1 });
            expect(list.locate('roads')).toEqual({
                parentId: 'transport',
                index: 0,
            });
            expect(list.locate('rail')).toEqual({
                parentId: 'transport',
                index: 1,
            });
            expect(list.locate('metro')).toEqual({
                parentId: 'rail',
                index: 0,
            });
        });

        it('says nothing for an item that is not there', () => {
            expect(create().locate('nothing')).toBeNull();
        });

        it('works before the list is connected', () => {
            const element = new NestedList();
            element.items = items();

            expect(element.locate('rail')).toEqual({
                parentId: 'transport',
                index: 1,
            });
        });
    });

    describe('rowOf', () => {
        it('gives the element of the row of a leaf', () => {
            const list = create();

            expect(list.rowOf('water')).toBe(row(list, 'water'));
            expect(list.rowOf('roads')).toBe(row(list, 'roads'));
        });

        it('gives the line of a group, not the items it holds', () => {
            const list = create();
            const line = list.rowOf('transport');

            expect(line?.classList.contains('nested-list__header')).toBe(true);
            expect(line?.contains(button(list, 'transport'))).toBe(true);
            expect(line?.contains(row(list, 'roads'))).toBe(false);
        });

        it('gives nothing for an item that is not there, or before it is drawn', () => {
            expect(create().rowOf('nothing')).toBeNull();

            const element = new NestedList();
            element.items = items();
            expect(element.rowOf('water')).toBeNull();
        });

        it('gives the row that is drawn now, which is a new one when the items change', () => {
            const list = create();
            const before = list.rowOf('water');

            list.items = items();

            expect(list.rowOf('water')).not.toBe(before);
            expect(list.rowOf('water')).toBe(row(list, 'water'));
        });

        it('gives the same row after the item is moved', () => {
            const list = create();
            const before = list.rowOf('water');

            list.move('water', { parentId: null, index: 0 });

            expect(list.rowOf('water')).toBe(before);
        });

        it('gives nothing for an item that was in the list and is not any more', () => {
            const list = create();

            list.items = [{ id: 'parks', label: 'Parks' }];

            expect(list.rowOf('water')).toBeNull();
            expect(list.rowOf('transport')).toBeNull();
        });
    });

    describe('move', () => {
        /** The ids of the rows a list is drawing, in the order of the page. */
        const rowsOf = (list: NestedList): string[] =>
            [...list.querySelectorAll<HTMLElement>('li[data-id]')].map(
                (each) => each.dataset.id as string
            );

        /** The ids of the items of a group (the top of the list for `null`). */
        const idsIn = (list: NestedList, parentId: string | null): string[] => {
            const holder =
                parentId === null
                    ? list.elems.list
                    : childrenOf(list, parentId);
            return [...holder.children].map(
                (each) => (each as HTMLElement).dataset.id as string
            );
        };

        /** The ids of the items of a group, as `items` says. */
        const itemsIn = (
            list: NestedList,
            parentId: string | null
        ): string[] => {
            const found = (
                all: readonly NestedListItem[]
            ): readonly NestedListItem[] | undefined => {
                if (parentId === null) return all;
                for (const each of all) {
                    if (!('children' in each)) continue;
                    if (each.id === parentId) return each.children;
                    const inside = found(each.children);
                    if (inside) return inside;
                }
                return undefined;
            };
            return (found(list.items) ?? []).map((each) => each.id);
        };

        it('puts an item at another position among its siblings', () => {
            const list = create();

            expect(list.move('water', { parentId: null, index: 0 })).toBe(true);

            expect(itemsIn(list, null)).toEqual(['water', 'transport']);
            expect(idsIn(list, null)).toEqual(['water', 'transport']);
            expect(list.locate('water')).toEqual({ parentId: null, index: 0 });
        });

        it('moves an item down inside its group: the index is where it ends up', () => {
            const list = create();

            list.move('roads', { parentId: 'transport', index: 1 });

            expect(itemsIn(list, 'transport')).toEqual(['rail', 'roads']);
            expect(idsIn(list, 'transport')).toEqual(['rail', 'roads']);
        });

        it('moves an item into another group, at the start, the middle or the end', () => {
            const list = create();

            list.move('water', { parentId: 'transport', index: 1 });
            expect(idsIn(list, 'transport')).toEqual([
                'roads',
                'water',
                'rail',
            ]);

            list.move('water', { parentId: 'transport', index: 0 });
            expect(idsIn(list, 'transport')).toEqual([
                'water',
                'roads',
                'rail',
            ]);

            list.move('water', { parentId: 'transport', index: 2 });
            expect(idsIn(list, 'transport')).toEqual([
                'roads',
                'rail',
                'water',
            ]);
            expect(itemsIn(list, null)).toEqual(['transport']);
            expect(idsIn(list, null)).toEqual(['transport']);
        });

        it('moves an item out of a group, to the top', () => {
            const list = create();

            list.move('roads', { parentId: null, index: 1 });

            expect(itemsIn(list, null)).toEqual([
                'transport',
                'roads',
                'water',
            ]);
            expect(idsIn(list, null)).toEqual(['transport', 'roads', 'water']);
            expect(idsIn(list, 'transport')).toEqual(['rail']);
        });

        it('moves an item into a group that is inside another one', () => {
            const list = create();

            list.move('water', { parentId: 'rail', index: 1 });

            expect(itemsIn(list, 'rail')).toEqual(['metro', 'water']);
            expect(idsIn(list, 'rail')).toEqual(['metro', 'water']);
        });

        it('moves an item into a group that has nothing in it', () => {
            const list = create([
                { id: 'empty', label: 'Empty', children: [] },
                { id: 'leaf', label: 'Leaf' },
            ]);

            list.move('leaf', { parentId: 'empty', index: 0 });

            expect(itemsIn(list, 'empty')).toEqual(['leaf']);
            expect(idsIn(list, 'empty')).toEqual(['leaf']);
            expect(idsIn(list, null)).toEqual(['empty']);
        });

        it('moves a group with everything it holds', () => {
            const list = create();
            list.expandAll();

            list.move('rail', { parentId: null, index: 0 });

            expect(itemsIn(list, null)).toEqual(['rail', 'transport', 'water']);
            expect(idsIn(list, null)).toEqual(['rail', 'transport', 'water']);
            expect(itemsIn(list, 'rail')).toEqual(['metro']);
            expect(row(list, 'metro').parentElement).toBe(
                childrenOf(list, 'rail')
            );
            expect(rowsOf(list)).toEqual([
                'rail',
                'metro',
                'transport',
                'roads',
                'water',
            ]);
        });

        it('keeps the position between the first and the end', () => {
            const list = create();

            list.move('roads', { parentId: 'transport', index: 99 });
            expect(itemsIn(list, 'transport')).toEqual(['rail', 'roads']);

            list.move('roads', { parentId: 'transport', index: -5 });
            expect(itemsIn(list, 'transport')).toEqual(['roads', 'rail']);
        });

        it('puts an item first for a position before the first, among many', () => {
            const list = create([
                { id: 'a', label: 'A' },
                { id: 'b', label: 'B' },
                { id: 'c', label: 'C' },
                { id: 'd', label: 'D' },
            ]);

            list.move('d', { parentId: null, index: -1 });

            expect(itemsIn(list, null)).toEqual(['d', 'a', 'b', 'c']);
            expect(idsIn(list, null)).toEqual(['d', 'a', 'b', 'c']);
        });

        it('does not change anything for the place the item is in, and says so', () => {
            const list = create();
            const before = list.items;

            expect(
                list.move('roads', { parentId: 'transport', index: 0 })
            ).toBe(false);
            expect(list.move('water', { parentId: null, index: 99 })).toBe(
                false
            );

            expect(list.items).toBe(before);
        });

        it('does not change anything for an item that is not there', () => {
            const list = create();
            const before = list.items;

            expect(list.move('nothing', { parentId: null, index: 0 })).toBe(
                false
            );

            expect(list.items).toBe(before);
        });

        it('does not change anything for a group that is not there, or is a leaf', () => {
            const list = create();
            const before = list.items;

            expect(list.move('roads', { parentId: 'nothing', index: 0 })).toBe(
                false
            );
            expect(list.move('roads', { parentId: 'water', index: 0 })).toBe(
                false
            );

            expect(list.items).toBe(before);
            expect(rowsOf(list)).toEqual([
                'transport',
                'roads',
                'rail',
                'metro',
                'water',
            ]);
        });

        it('does not let a group go inside what it holds, at any depth', () => {
            const list = create([
                {
                    id: 'a',
                    label: 'A',
                    children: [
                        {
                            id: 'b',
                            label: 'B',
                            children: [{ id: 'c', label: 'C', children: [] }],
                        },
                    ],
                },
            ]);
            const before = list.items;

            expect(list.move('a', { parentId: 'c', index: 0 })).toBe(false);
            expect(list.move('a', { parentId: 'b', index: 0 })).toBe(false);

            expect(list.items).toBe(before);
        });

        it('does not let a group go inside itself, or inside what it holds', () => {
            const list = create();
            const before = list.items;

            expect(
                list.move('transport', { parentId: 'transport', index: 0 })
            ).toBe(false);
            expect(list.move('transport', { parentId: 'rail', index: 0 })).toBe(
                false
            );

            expect(list.items).toBe(before);
        });

        it('keeps the rows and what the page drew in them: it does not draw again', () => {
            const list = create();
            const render = vi.fn(() => document.createElement('span'));
            list.renderLeaf = render;
            list.renderGroup = render;
            const roads = row(list, 'roads');
            const extra = roads.querySelector('span');
            render.mockClear();

            list.move('roads', { parentId: 'rail', index: 0 });

            expect(render).not.toHaveBeenCalled();
            expect(row(list, 'roads')).toBe(roads);
            expect(roads.querySelector('span')).toBe(extra);
            expect(roads.parentElement).toBe(childrenOf(list, 'rail'));
        });

        it('keeps which groups are expanded, and in the order of the page', () => {
            const list = create();
            list.expandAll();

            list.move('rail', { parentId: null, index: 0 });

            expect(list.expandedIds).toEqual(['rail', 'transport']);
            expect(childrenOf(list, 'rail').hidden).toBe(false);
            expect(childrenOf(list, 'transport').hidden).toBe(false);
        });

        it('leaves a group collapsed when something is moved into it', () => {
            const list = create();

            list.move('water', { parentId: 'transport', index: 0 });

            expect(list.expandedIds).toEqual([]);
            expect(childrenOf(list, 'transport').hidden).toBe(true);
        });

        it('keeps the focus where it was', () => {
            const list = create();
            const toggle = button(list, 'transport');
            toggle.focus();
            expect(document.activeElement).toBe(toggle.elems.control);

            list.move('transport', { parentId: null, index: 1 });

            expect(document.activeElement).toBe(toggle.elems.control);
        });

        it('does not take the focus from what is not in the row', () => {
            const list = create();
            const other = button(list, 'transport');
            other.focus();

            list.move('water', { parentId: null, index: 0 });

            expect(document.activeElement).toBe(other.elems.control);
        });

        it('keeps the items it was given, and the groups it did not touch', () => {
            const x: NestedListItem = { id: 'x', label: 'X' };
            const a: NestedListItem = { id: 'a', label: 'A', children: [x] };
            const b: NestedListItem = { id: 'b', label: 'B', children: [] };
            const c: NestedListItem = {
                id: 'c',
                label: 'C',
                children: [{ id: 'w', label: 'W' }],
            };
            const list = create([a, b, c]);

            list.move('x', { parentId: 'b', index: 0 });

            const [movedA, movedB, movedC] = list.items;
            // The groups the item left and went into are new; the other is not.
            expect(movedA).not.toBe(a);
            expect(movedB).not.toBe(b);
            expect(movedC).toBe(c);
            // The item itself is the object the page gave.
            expect('children' in movedB && movedB.children[0]).toBe(x);
        });

        it('does not change the items it was given', () => {
            const given = items();
            const copy = structuredClone(given);
            const list = create(given);

            expect(list.move('roads', { parentId: 'rail', index: 0 })).toBe(
                true
            );
            expect(list.move('rail', { parentId: null, index: 0 })).toBe(true);

            expect(given).toEqual(copy);
        });

        it('does not dispatch anything: it is the page that moves', () => {
            const list = create();
            const heard = listen(list);
            list.expandAll();

            list.move('rail', { parentId: null, index: 0 });
            list.move('water', { parentId: 'transport', index: 0 });

            expect(heard).not.toHaveBeenCalled();
        });

        it('draws what it moved when the list is connected later', () => {
            const element = new NestedList();
            element.items = items();

            expect(element.move('water', { parentId: null, index: 0 })).toBe(
                true
            );
            document.body.append(element);

            expect(idsIn(element, null)).toEqual(['water', 'transport']);
        });

        it('is what a list draws again from its items', () => {
            const list = create();
            list.move('roads', { parentId: 'rail', index: 0 });
            const order = rowsOf(list);

            list.items = list.items;

            expect(rowsOf(list)).toEqual(order);
        });
    });
});
