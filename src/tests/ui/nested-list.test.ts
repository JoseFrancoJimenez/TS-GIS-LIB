// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NestedList } from '@/ui/nestedList/nested-list';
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
const button = (list: NestedList, id: string): HTMLButtonElement => {
    const found = row(list, id).querySelector<HTMLButtonElement>(
        ':scope > .nested-list__header > button'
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
            expect(toggle.type).toBe('button');
            expect(toggle.textContent).toBe('Transport');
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

            expect(
                button(list, 'transport')
                    .querySelector('.nested-list__twisty')
                    ?.getAttribute('aria-hidden')
            ).toBe('true');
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
});
