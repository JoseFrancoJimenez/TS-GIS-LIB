import type { NestedListPosition } from '@/ui/nestedList';

/**
 * A sibling of the item that is dragged: another item of the same group, as
 * far as dragging is concerned. A group is all of it (its line and what it
 * holds, if it is open), since it moves as one.
 */
interface DropRow {
    id: string;
    /** Position among the siblings, counting the item that is dragged. */
    index: number;
    top: number;
    bottom: number;
}

/** What the page shows of where the item would go. */
interface DropMarker {
    /** A line over the top (`before`) or under the bottom (`after`) of the row. */
    kind: 'before' | 'after';
    rowId: string;
}

/** Where the dragged item would go: what `move` takes, and what to show. */
interface DropTarget extends NestedListPosition {
    marker: DropMarker;
}

/**
 * Tells where the item that is being dragged would go if the pointer was let
 * go at height `y`, or `null` if nowhere: when `y` is over where the item is,
 * which is not given in `siblings`, the same as no change.
 *
 * An item only moves inside its group: it is never put in another one, and not
 * taken out of its own, whatever there is under the pointer. So `siblings` are
 * the other items of its group, from the top to the bottom, without the dragged
 * one, and `from` is where the dragged item is now (its group is the group it
 * goes in).
 *
 * - Over a sibling, its upper half is before it, the lower half after it.
 * - Over the first sibling (or above it), before it; under the last one (or
 *   below it), after it: the end of the group.
 */
const findDropTarget = (
    siblings: readonly DropRow[],
    y: number,
    from: NestedListPosition
): DropTarget | null => {
    if (siblings.length === 0) return null;

    const first = siblings[0];
    const last = siblings[siblings.length - 1];
    if (y < first.top) return beside(first, 'before', from);
    if (y >= last.bottom) return beside(last, 'after', from);

    const row = siblings.find((each) => y >= each.top && y < each.bottom);
    if (!row) return null;

    const where = (y - row.top) / (row.bottom - row.top);
    return beside(row, where < 0.5 ? 'before' : 'after', from);
};

/**
 * A place beside a sibling. The position counts the dragged item among its
 * siblings, and `move` counts without it: if it is before the place, the place
 * is one less.
 */
const beside = (
    row: DropRow,
    edge: 'before' | 'after',
    from: NestedListPosition
): DropTarget => {
    const index = edge === 'before' ? row.index : row.index + 1;

    return {
        parentId: from.parentId,
        index: from.index < index ? index - 1 : index,
        marker: { kind: edge, rowId: row.id },
    };
};

export { findDropTarget };
export type { DropRow, DropMarker, DropTarget };
