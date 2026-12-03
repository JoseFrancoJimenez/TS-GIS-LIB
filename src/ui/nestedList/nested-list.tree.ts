import type {
    NestedListGroup,
    NestedListItem,
    NestedListPosition,
} from './nested-list.types';

/** Operations on a tree of items. They never change the items they are given. */

/** Whether an item is a group (it has `children`, even if there are none). */
const isGroup = (item: NestedListItem): item is NestedListGroup =>
    'children' in item;

/** The ids of the groups in `items`, at any depth, in document order. */
const groupIdsOf = (
    items: readonly NestedListItem[],
    ids = new Set<string>()
): Set<string> => {
    for (const item of items) {
        if (!isGroup(item)) continue;
        ids.add(item.id);
        groupIdsOf(item.children, ids);
    }
    return ids;
};

/** The item with that id, at any depth. */
const findItem = (
    items: readonly NestedListItem[],
    id: string
): NestedListItem | undefined => {
    for (const item of items) {
        if (item.id === id) return item;
        const found = isGroup(item) ? findItem(item.children, id) : undefined;
        if (found) return found;
    }
    return undefined;
};

/** The items a group holds, or the top ones for `null`. */
const childrenOf = (
    items: readonly NestedListItem[],
    parentId: string | null
): readonly NestedListItem[] => {
    if (parentId === null) return items;
    const parent = findItem(items, parentId);
    return parent && isGroup(parent) ? parent.children : [];
};

/** Where an item is. */
const locateItem = (
    items: readonly NestedListItem[],
    id: string,
    parentId: string | null = null
): NestedListPosition | null => {
    for (const [index, item] of items.entries()) {
        if (item.id === id) return { parentId, index };
        if (!isGroup(item)) continue;

        const found = locateItem(item.children, id, item.id);
        if (found) return found;
    }
    return null;
};

/** Whether `id` is the id of `item` or of an item inside it. */
const holds = (item: NestedListItem, id: string): boolean =>
    item.id === id ||
    (isGroup(item) && item.children.some((child) => holds(child, id)));

/**
 * The items with the one that has that id taken out, wherever it is. A group on
 * the way to it is a new object; what does not hold it is kept as it is, and so
 * is the array if nothing was taken out of it.
 */
const without = (
    items: readonly NestedListItem[],
    id: string
): readonly NestedListItem[] => {
    let changed = false;
    const kept: NestedListItem[] = [];

    for (const item of items) {
        if (item.id === id) {
            changed = true;
            continue;
        }
        if (isGroup(item)) {
            const children = without(item.children, id);
            if (children !== item.children) {
                changed = true;
                kept.push({ ...item, children });
                continue;
            }
        }
        kept.push(item);
    }
    return changed ? kept : items;
};

/** The items with `item` added to a group (or the top, for `null`) at `index`. */
const insertInto = (
    items: readonly NestedListItem[],
    parentId: string | null,
    index: number,
    item: NestedListItem
): readonly NestedListItem[] => {
    if (parentId === null) {
        return [...items.slice(0, index), item, ...items.slice(index)];
    }

    let changed = false;
    const result = items.map((each) => {
        if (!isGroup(each)) return each;

        const children = insertInto(
            each.children,
            each.id === parentId ? null : parentId,
            index,
            item
        );
        if (children === each.children) return each;

        changed = true;
        return { ...each, children };
    });
    return changed ? result : items;
};

/**
 * The items with one moved to a position, or `null` if nothing would change:
 * there is no such item, the group it is to go in is not a group of the items,
 * the group is the item itself or one of its own (a group cannot go inside
 * itself) or the item is already there. The position is where the item ends up
 * among its new siblings, counted without it; it is kept between the first and
 * the end.
 */
const moveItem = (
    items: readonly NestedListItem[],
    id: string,
    to: NestedListPosition
): readonly NestedListItem[] | null => {
    const item = findItem(items, id);
    const from = locateItem(items, id);
    if (!item || !from) return null;

    if (to.parentId !== null) {
        const parent = findItem(items, to.parentId);
        if (!parent || !isGroup(parent) || holds(item, to.parentId)) {
            return null;
        }
    }

    const rest = without(items, id);
    const siblings = childrenOf(rest, to.parentId);
    const index = Math.min(Math.max(to.index, 0), siblings.length);
    if (from.parentId === to.parentId && from.index === index) return null;

    return insertInto(rest, to.parentId, index, item);
};

export { isGroup, groupIdsOf, findItem, childrenOf, locateItem, moveItem };
