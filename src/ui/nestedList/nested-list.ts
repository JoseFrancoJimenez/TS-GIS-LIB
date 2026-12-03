import './nested-list.css';
import * as NestedListConstants from './nested-list.constants';
import type {
    NestedListElements,
    NestedListExpandChangeDetail,
    NestedListGroup,
    NestedListItem,
    NestedListLeaf,
    NestedListPosition,
    NestedListRender,
} from './nested-list.types';
import {
    childrenOf,
    groupIdsOf,
    isGroup,
    locateItem,
    moveItem,
} from './nested-list.tree';
import type { GroupRow } from './nested-list.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { generateId } from '@/utils/core';

const css = NestedListConstants.CSS_CLASSES;

/**
 * Nested list component: a list of items, some of which are groups that hold
 * other items and open and close. It knows nothing about what the items are
 * (layers, files, sections): the page says how each one is drawn. With no
 * groups it is a plain list. It does not position itself: place it with CSS or
 * add it to a container.
 *
 * ```typescript
 * const list = new NestedList();
 * list.items = [
 *     {
 *         id: 'transport',
 *         label: 'Transport',
 *         children: [
 *             { id: 'roads', label: 'Roads' },
 *             { id: 'railways', label: 'Railways' },
 *         ],
 *     },
 *     { id: 'water', label: 'Water' },
 * ];
 * list.renderLeaf = (leaf) => switchFor(leaf.id);
 * list.expandAll();
 * list.addEventListener('expandchange', (event) => {
 *     const { id, expanded } = (
 *         event as CustomEvent<NestedListExpandChangeDetail>
 *     ).detail;
 *     console.log(id, expanded);
 * });
 * container.append(list);
 * ```
 *
 * - `items` property: the items, from the top. An item with `children` is a
 *   group and has to have a `label`: it is the name of the button that expands
 *   and collapses it. An item without them is a leaf, and its `label` is
 *   optional. The `id` of every item is unique among all of them: it is how
 *   the list tells them apart, and what the renderers and the events give back.
 * - `renderLeaf` and `renderGroup` properties: what goes after the label, in
 *   the row of a leaf and next to the button of a group (never inside it, as a
 *   button cannot hold controls): a string is shown as text, a node is put in
 *   the row as it is, `null` (the default, and what a function may return)
 *   draws nothing. A leaf with no `label` shows only what `renderLeaf` draws,
 *   so the page can draw the whole row.
 * - `expandedIds` property: the ids of the groups that are expanded. Groups
 *   start collapsed. `expand(id)`, `collapse(id)` and `expandAll()` change it,
 *   and so does the user. Only a group that is in the items can be expanded: set
 *   the items first. When the items change, the groups that are still there
 *   keep their state, so a list that is refreshed does not close on the user.
 * - `expandchange` event (bubbles): the user expanded or collapsed a group,
 *   `{ id, expanded }` as detail. It is not dispatched when the page does it.
 * - `move(id, { parentId, index })` puts an item (a leaf, or a group with all
 *   it holds) in a group (`parentId`, `null` for the top of the list) at `index`,
 *   which is where it ends up among its new siblings, counted without it (it is
 *   kept between the first and the end). It returns whether anything changed:
 *   it does not if there is no such item, `parentId` is not the id of a group,
 *   a group is to go inside itself or inside what it holds, or the item is
 *   already there. `locate(id)` tells where an item is, in the same terms, and
 *   `rowOf(id)` gives the element of its row (the line of a group, not what it
 *   holds), for a page that measures or points at the rows. The
 *   list has no way for the user to reorder it: a page that has one (a drag
 *   handle, buttons) calls `move`. The rows are moved, not drawn again, so what
 *   the page drew in them keeps its state, a group keeps being expanded or
 *   collapsed, and the focus stays where it was. It dispatches nothing, as with
 *   the other changes the page makes. `items` returns the new order: the items
 *   are the same objects, but the arrays and the groups on the way to a moved
 *   item are new.
 * - The button of a group is a `Button` with `aria-expanded` and
 *   `aria-controls`, so Tab reaches it, Enter and Space press it. It is not a
 *   `tree`: there is no selection, and the arrow keys do not move through it.
 *
 * CSS variables on the host: `--nested-list-indent` (of a list inside a
 * group), `--nested-list-row-padding`, `--nested-list-row-radius` and
 * `--nested-list-hover-background` (of a group's button).
 */
class NestedList extends WebComponent<NestedListElements> {
    static readonly tagName: string = NestedListConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The groups to expand have to be in the items. */
    protected override readonly configureLast = ['expandedIds'];

    /** The items, from the top. */
    #items: readonly NestedListItem[] = [];

    /** What goes after the label of a leaf. */
    #renderLeaf: NestedListRender<NestedListLeaf> | null = null;

    /** What goes next to the button of a group. */
    #renderGroup: NestedListRender<NestedListGroup> | null = null;

    /** The ids of all the groups there are, in document order. */
    #groupIds = new Set<string>();
    /** The ids of the groups that are expanded: always groups that exist. */
    #expanded = new Set<string>();
    /** The parts of the row of every group drawn, by `id`. */
    #rows = new Map<string, GroupRow>();

    /** The row of every item drawn, to move it without drawing again. */
    #nodes = new Map<string, HTMLLIElement>();

    /** The items, from the top. */
    get items(): readonly NestedListItem[] {
        return this.#items;
    }

    /**
     * @param items - The items, from the top. The groups that are still there
     * keep their state.
     */
    set items(items: readonly NestedListItem[]) {
        this.#items = items;
        // A group that is gone is not expanded any more; the others keep it.
        this.#groupIds = groupIdsOf(items);
        for (const id of this.#expanded) {
            if (!this.#groupIds.has(id)) this.#expanded.delete(id);
        }
        this.#draw();
    }

    /** What goes after the label of a leaf. */
    get renderLeaf(): NestedListRender<NestedListLeaf> | null {
        return this.#renderLeaf;
    }

    /** @param render - Makes what goes after the label of a leaf, or `null` for nothing. */
    set renderLeaf(render: NestedListRender<NestedListLeaf> | null) {
        this.#renderLeaf = render;
        this.#draw();
    }

    /** What goes next to the button of a group. */
    get renderGroup(): NestedListRender<NestedListGroup> | null {
        return this.#renderGroup;
    }

    /** @param render - Makes what goes next to the button of a group, or `null` for nothing. */
    set renderGroup(render: NestedListRender<NestedListGroup> | null) {
        this.#renderGroup = render;
        this.#draw();
    }

    /** The ids of the groups that are expanded, in document order. */
    get expandedIds(): string[] {
        return [...this.#groupIds].filter((id) => this.#expanded.has(id));
    }

    /**
     * Expands those groups and collapses the others. Ids of no group are ignored.
     *
     * @param ids - The ids of the groups to expand.
     */
    set expandedIds(ids: readonly string[]) {
        this.#expanded = new Set(ids.filter((id) => this.#groupIds.has(id)));
        this.#reflectAll();
    }

    /**
     * Expands a group. Does nothing if `id` is not the id of a group.
     *
     * @param id - The `id` of the group.
     */
    expand(id: string): void {
        this.#setExpanded(id, true);
    }

    /**
     * Collapses a group. Does nothing if `id` is not the id of a group.
     *
     * @param id - The `id` of the group.
     */
    collapse(id: string): void {
        this.#setExpanded(id, false);
    }

    /** Expands every group, at any depth. */
    expandAll(): void {
        this.#expanded = new Set(this.#groupIds);
        this.#reflectAll();
    }

    /**
     * The element of the row of an item, for a page to measure it or point at
     * it: the `<li>` of a leaf, the line of a group (its button and what is
     * next to it, not the items it holds). `null` if there is no such item, or
     * the list has not drawn it. A new one is drawn when the items or a renderer
     * change.
     *
     * @param id - The `id` of the item.
     * @returns The element of the row.
     */
    rowOf(id: string): HTMLElement | null {
        return this.#rows.get(id)?.header ?? this.#nodes.get(id) ?? null;
    }

    /**
     * Where an item is.
     *
     * @param id - The `id` of the item.
     * @returns The group it is in and its index there, or `null` if there is no such item.
     */
    locate(id: string): NestedListPosition | null {
        return locateItem(this.#items, id);
    }

    /**
     * Moves an item. It dispatches nothing.
     *
     * @param id - The `id` of the item.
     * @param to - The group it goes in (`null` for the top) and its index there.
     * @returns Whether it changed anything: see the class.
     */
    move(id: string, to: NestedListPosition): boolean {
        const items = moveItem(this.#items, id, to);
        if (!items) return false;

        this.#items = items;
        this.#groupIds = groupIdsOf(items);
        this.#placeRow(id);
        return true;
    }

    /** Draws the items there are. */
    afterRender(): void {
        this.#draw();
    }

    /** @returns The markup: the root list, where the items are drawn from `items`. */
    html(): string {
        return `<ul class="${css.children}" data-elem="list"></ul>`;
    }

    /** Draws the items again, from nothing. Before the first render, it waits for it. */
    #draw(): void {
        if (!this.rendered) return;

        this.#rows.clear();
        this.#nodes.clear();
        this.elems.list.replaceChildren(
            ...this.#items.map((item) => this.#buildItem(item))
        );
    }

    /**
     * The row of an item, with what it holds.
     *
     * @param item - A leaf or a group.
     * @returns The `<li>`.
     */
    #buildItem(item: NestedListItem): HTMLLIElement {
        return isGroup(item) ? this.#buildGroup(item) : this.#buildLeaf(item);
    }

    /**
     * A leaf: its label, if it has one, and what the page draws after it.
     *
     * @param leaf - The leaf.
     * @returns The `<li>`.
     */
    #buildLeaf(leaf: NestedListLeaf): HTMLLIElement {
        const item = document.createElement('li');
        item.className = css.leaf;
        item.dataset.id = leaf.id;
        this.#nodes.set(leaf.id, item);

        if (leaf.label) item.append(this.#buildLabel(leaf.label));
        const extras = this.#buildExtras(this.#renderLeaf, leaf);
        if (extras) item.append(extras);
        return item;
    }

    /**
     * A group: the button that expands it, with its label, what the page draws
     * next to the button, and the list of its items, which the button controls.
     *
     * @param group - The group.
     * @returns The `<li>`.
     */
    #buildGroup(group: NestedListGroup): HTMLLIElement {
        const item = document.createElement('li');
        item.className = css.group;
        item.dataset.id = group.id;
        this.#nodes.set(group.id, item);

        const childrenId = generateId(NestedListConstants.CHILDREN_ID_PREFIX);
        const button = this.#buildDisclosure(group, childrenId);

        const header = document.createElement('div');
        header.className = css.header;
        header.append(button);
        const extras = this.#buildExtras(this.#renderGroup, group);
        if (extras) header.append(extras);

        const children = document.createElement('ul');
        children.className = css.children;
        children.id = childrenId;
        children.append(
            ...group.children.map((child) => this.#buildItem(child))
        );

        item.append(header, children);
        this.#rows.set(group.id, { header, button, children });
        this.#reflect(group.id);
        return item;
    }

    /**
     * The button of a group that expands it: its label, and the arrow as its
     * icon (the `icon` is the class of an element, here one the stylesheet
     * draws). `aria-expanded` is set when the group is shown.
     *
     * @param group - The group.
     * @param childrenId - The `id` of the list of its items, which the button controls.
     * @returns The button.
     */
    #buildDisclosure(group: NestedListGroup, childrenId: string): Button {
        const button = new Button().configure({
            className: css.disclosure,
            icon: css.twisty,
            text: group.label,
        });
        button.setAttribute('aria-controls', childrenId);
        button.addEventListener('click', () => this.#onToggle(group.id));
        return button;
    }

    /**
     * The label of a row.
     *
     * @param text - The text.
     * @returns The `<span>`.
     */
    #buildLabel(text: string): HTMLSpanElement {
        const label = document.createElement('span');
        label.className = css.label;
        label.textContent = text;
        return label;
    }

    /**
     * What the page draws for an item.
     *
     * @param render - What makes it, or `null` if the page draws nothing.
     * @param item - The item.
     * @returns The `<span>` that holds it, or `null` if there is nothing.
     */
    #buildExtras<T extends NestedListItem>(
        render: NestedListRender<T> | null,
        item: T
    ): HTMLSpanElement | null {
        const content = render?.(item) ?? null;
        if (content === null || content === '') return null;

        const extras = document.createElement('span');
        extras.className = css.extras;
        if (typeof content === 'string') extras.textContent = content;
        else extras.append(content);
        return extras;
    }

    /**
     * Puts the row of an item where `items` says it is, without drawing it
     * again. There are no rows before the first render, and nothing to do.
     * Moving a node takes the focus from what had it inside: it goes back to it.
     *
     * @param id - The `id` of the item.
     */
    #placeRow(id: string): void {
        const row = this.#nodes.get(id);
        const at = locateItem(this.#items, id);
        if (!row || !at) return;

        const list =
            at.parentId === null
                ? this.elems.list
                : this.#rows.get(at.parentId)?.children;
        if (!list) return;

        const next = childrenOf(this.#items, at.parentId)[at.index + 1];
        const focused = document.activeElement;

        list.insertBefore(row, (next && this.#nodes.get(next.id)) || null);
        if (
            focused instanceof HTMLElement &&
            document.activeElement !== focused
        ) {
            focused.focus();
        }
    }

    /**
     * Expands or collapses a group, if it is one.
     *
     * @param id - The `id` of the group.
     * @param expanded - `true` to expand it.
     */
    #setExpanded(id: string, expanded: boolean): void {
        if (!this.#groupIds.has(id)) return;

        if (expanded) this.#expanded.add(id);
        else this.#expanded.delete(id);
        this.#reflect(id);
    }

    /**
     * Shows the state of a group in its button and in its list.
     *
     * @param id - The `id` of the group.
     */
    #reflect(id: string): void {
        const row = this.#rows.get(id);
        if (!row) return;

        const expanded = this.#expanded.has(id);
        row.button.setAttribute('aria-expanded', String(expanded));
        row.children.hidden = !expanded;
    }

    /** Shows the state of every group. */
    #reflectAll(): void {
        for (const id of this.#rows.keys()) this.#reflect(id);
    }

    /**
     * The user pressed the button of a group: it expands or collapses, and
     * `expandchange` says so.
     *
     * @param id - The `id` of the group.
     */
    #onToggle(id: string): void {
        const expanded = !this.#expanded.has(id);
        this.#setExpanded(id, expanded);
        this.dispatchEvent(
            new CustomEvent<NestedListExpandChangeDetail>(
                NestedListConstants.EXPAND_CHANGE_EVENT,
                { detail: { id, expanded }, bubbles: true }
            )
        );
    }
}

/** Registers the nested list as a custom element. */
customElements.define(NestedList.tagName, NestedList);

export { NestedList };
