import type { NestedListPosition } from '@/ui/nestedList';

/**
 * A row of the toc, as far as dragging is concerned. A group is its own line,
 * not the items it holds, and a row that is not on the screen (in a group that
 * is collapsed) is not given.
 */
interface DropRow {
    id: string;
    parentId: string | null;
    /** Position among its siblings, counting the item that is dragged. */
    index: number;
    isGroup: boolean;
    /** For a group: whether it is open. */
    expanded: boolean;
    /** For a group: how many items it holds. */
    childCount: number;
    top: number;
    bottom: number;
}

/** What the page shows of where the item would go. */
interface DropMarker {
    /**
     * `before` or `after`: a line over the top or under the bottom of the row.
     * `into`: the row, a group, is marked as the place the item goes in.
     * `end`: a line under the whole list (`rowId` is its last row).
     */
    kind: 'before' | 'after' | 'into' | 'end';
    rowId: string;
}

/** Where the dragged item would go: what `move` takes, and what to show. */
interface DropTarget extends NestedListPosition {
    marker: DropMarker;
}

/**
 * How much of the height of a group marks the edges: dropping on the first
 * third of it puts the item before the group, on the last third after it (if
 * it is closed), and in between, in it.
 */
const EDGE = 1 / 3;

/**
 * A place beside a row. The position counts the dragged item in its siblings,
 * and `move` counts without it: if it is in the same group and before the
 * place, the place is one less.
 */
const beside = (
    row: DropRow,
    edge: 'before' | 'after',
    from: NestedListPosition
): DropTarget => {
    const index = edge === 'before' ? row.index : row.index + 1;
    const shifts = row.parentId === from.parentId && from.index < index;

    return {
        parentId: row.parentId,
        index: shifts ? index - 1 : index,
        marker: { kind: edge, rowId: row.id },
    };
};

/**
 * The end of the top level, for a pointer under everything. The last row may be
 * in a group, and the item is not meant to go in it for being let go under it.
 */
const atEnd = (rows: readonly DropRow[]): DropTarget => ({
    parentId: null,
    index: rows.filter((row) => row.parentId === null).length,
    marker: { kind: 'end', rowId: rows[rows.length - 1].id },
});

/** A place in a group. */
const inside = (row: DropRow, index: number): DropTarget => ({
    parentId: row.id,
    index,
    marker: { kind: 'into', rowId: row.id },
});

/**
 * Tells where the item that is being dragged would go if the pointer was let
 * go at height `y`, or `null` if nowhere: when `y` is over where the item is,
 * which is not given in `rows`, the same as no change.
 *
 * `rows` are the rows of the toc from the top to the bottom, without the
 * dragged item or what it holds (nothing can go inside itself). `from` is
 * where the dragged item is now.
 *
 * - A leaf: its upper half is before it, the lower half after it.
 * - A group that is open: the first third is before it; the rest, in it as its
 *   first item (what is after it is what it holds).
 * - A group that is closed: the first third is before it, the last third after
 *   it, and in between, in it as its last item.
 * - Over the first row, before it; under the last one, at the end of the top
 *   level (the last row may be in a group, which is not where it goes).
 */
const findDropTarget = (
    rows: readonly DropRow[],
    y: number,
    from: NestedListPosition
): DropTarget | null => {
    if (rows.length === 0) return null;

    const first = rows[0];
    const last = rows[rows.length - 1];
    if (y < first.top) return beside(first, 'before', from);
    if (y >= last.bottom) return atEnd(rows);

    const row = rows.find((each) => y >= each.top && y < each.bottom);
    if (!row) return null;

    const where = (y - row.top) / (row.bottom - row.top);
    if (!row.isGroup)
        return beside(row, where < 0.5 ? 'before' : 'after', from);
    if (where < EDGE) return beside(row, 'before', from);
    if (row.expanded) return inside(row, 0);
    return where >= 1 - EDGE
        ? beside(row, 'after', from)
        : inside(row, row.childCount);
};

export { findDropTarget };
export type { DropRow, DropMarker, DropTarget };
