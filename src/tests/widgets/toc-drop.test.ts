import { describe, expect, it } from 'vitest';
import { findDropTarget } from '@/widgets/toc/toc.drop';
import type { DropRow } from '@/widgets/toc/toc.drop';

/** A leaf row, 30 high. */
const leaf = (
    id: string,
    index: number,
    top: number,
    parentId: string | null = null
): DropRow => ({
    id,
    parentId,
    index,
    isGroup: false,
    expanded: false,
    childCount: 0,
    top,
    bottom: top + 30,
});

/** A group row, 30 high. */
const group = (
    id: string,
    index: number,
    top: number,
    options: {
        expanded?: boolean;
        childCount?: number;
        parentId?: string | null;
    } = {}
): DropRow => ({
    id,
    parentId: options.parentId ?? null,
    index,
    isGroup: true,
    expanded: options.expanded ?? false,
    childCount: options.childCount ?? 0,
    top,
    bottom: top + 30,
});

const TOP = { parentId: null, index: 0 };

describe('findDropTarget', () => {
    it('finds nothing when there are no rows', () => {
        expect(findDropTarget([], 10, TOP)).toBeNull();
    });

    describe('a leaf', () => {
        // The dragged item is the first one, at 0-30: it is not in the rows.
        const rows = [leaf('b', 1, 30), leaf('c', 2, 60)];

        it('is before it in its upper half, and after it in its lower half', () => {
            expect(findDropTarget(rows, 40, TOP)).toMatchObject({
                parentId: null,
                marker: { kind: 'before', rowId: 'b' },
            });
            expect(findDropTarget(rows, 50, TOP)).toMatchObject({
                parentId: null,
                marker: { kind: 'after', rowId: 'b' },
            });
        });

        it('counts the position without the item that is dragged, if it is before it', () => {
            // Before b, after the dragged item that was before b: 0.
            expect(findDropTarget(rows, 40, TOP)?.index).toBe(0);
            // After b: 2, and one less for the dragged item that was before.
            expect(findDropTarget(rows, 50, TOP)?.index).toBe(1);
            expect(findDropTarget(rows, 80, TOP)?.index).toBe(2);
        });

        it('counts the position as it is if the dragged item is after it', () => {
            const from = { parentId: null, index: 2 };

            expect(findDropTarget(rows, 40, from)?.index).toBe(1);
            expect(findDropTarget(rows, 50, from)?.index).toBe(2);
        });

        it('does not count it when the place is where the dragged item is', () => {
            // The dragged item is second: after the first one is where it is.
            const only = [leaf('a', 0, 0), leaf('c', 2, 60)];
            const from = { parentId: null, index: 1 };

            expect(findDropTarget(only, 20, from)).toMatchObject({
                parentId: null,
                index: 1,
            });
        });

        it('is after a leaf from the middle of it', () => {
            expect(findDropTarget(rows, 45, TOP)?.marker).toEqual({
                kind: 'after',
                rowId: 'b',
            });
        });

        it('counts the position as it is if the dragged item is in another group', () => {
            const from = { parentId: 'g', index: 0 };

            expect(findDropTarget(rows, 40, from)?.index).toBe(1);
            expect(findDropTarget(rows, 50, from)?.index).toBe(2);
        });

        it('belongs to a row from its top, and not from its bottom', () => {
            expect(findDropTarget(rows, 30, TOP)?.marker).toEqual({
                kind: 'before',
                rowId: 'b',
            });
            expect(findDropTarget(rows, 60, TOP)?.marker).toEqual({
                kind: 'before',
                rowId: 'c',
            });
        });

        it('is before the first row over it, and at the end under the last row', () => {
            expect(findDropTarget(rows, -20, TOP)?.marker).toEqual({
                kind: 'before',
                rowId: 'b',
            });
            expect(findDropTarget(rows, 90, TOP)).toEqual({
                parentId: null,
                index: 2,
                marker: { kind: 'end', rowId: 'c' },
            });
            expect(findDropTarget(rows, 500, TOP)?.marker).toEqual({
                kind: 'end',
                rowId: 'c',
            });
        });

        it('has the end after the siblings of the top level that are left, not counting the rows in groups', () => {
            const nested = [
                group('g', 0, 0, { expanded: true, childCount: 2 }),
                leaf('x', 0, 30, 'g'),
                leaf('y', 1, 60, 'g'),
            ];

            expect(findDropTarget(nested, 500, TOP)).toEqual({
                parentId: null,
                index: 1,
                marker: { kind: 'end', rowId: 'y' },
            });
        });

        it('has the end after the siblings that are left, not counting the dragged item', () => {
            // The dragged item was the first of three: two are left.
            expect(findDropTarget(rows, 500, TOP)?.index).toBe(2);
            // With only one row left, it is the second.
            expect(findDropTarget([leaf('b', 1, 30)], 500, TOP)?.index).toBe(1);
        });

        it('is nowhere over the place of the item that is dragged', () => {
            // The dragged item was between a and c, at 30-60.
            const around = [leaf('a', 0, 0), leaf('c', 2, 60)];

            expect(
                findDropTarget(around, 45, { parentId: null, index: 1 })
            ).toBeNull();
        });
    });

    describe('a group that is open', () => {
        const rows = [group('g', 0, 0, { expanded: true, childCount: 2 })];

        it('is before it in its first third', () => {
            expect(
                findDropTarget([...rows, leaf('x', 1, 90)], 5, TOP)
            ).toMatchObject({
                parentId: null,
                index: 0,
                marker: { kind: 'before', rowId: 'g' },
            });
        });

        it('is in it, as its first item, in the rest of it', () => {
            const all = [...rows, leaf('x', 1, 90)];

            expect(findDropTarget(all, 15, TOP)).toEqual({
                parentId: 'g',
                index: 0,
                marker: { kind: 'into', rowId: 'g' },
            });
            expect(findDropTarget(all, 29, TOP)).toEqual({
                parentId: 'g',
                index: 0,
                marker: { kind: 'into', rowId: 'g' },
            });
        });

        it('is not after it, since what is after it is what it holds', () => {
            const all = [...rows, leaf('x', 1, 90)];

            expect(findDropTarget(all, 29, TOP)?.marker.kind).toBe('into');
        });
    });

    describe('a group that is closed', () => {
        const rows = [group('g', 1, 30, { childCount: 3 }), leaf('c', 2, 60)];
        // Where the dragged item is: the first one, at 0-30.

        it('is before it in its first third', () => {
            expect(findDropTarget(rows, 35, TOP)).toMatchObject({
                parentId: null,
                index: 0,
                marker: { kind: 'before', rowId: 'g' },
            });
        });

        it('is after it in its last third', () => {
            expect(findDropTarget(rows, 55, TOP)).toMatchObject({
                parentId: null,
                index: 1,
                marker: { kind: 'after', rowId: 'g' },
            });
        });

        it('is in it, as its last item, in between', () => {
            expect(findDropTarget(rows, 45, TOP)).toEqual({
                parentId: 'g',
                index: 3,
                marker: { kind: 'into', rowId: 'g' },
            });
        });

        it('splits its height in thirds', () => {
            // 30-60: up to 40 is the first third, from 50 the last.
            expect(findDropTarget(rows, 39, TOP)?.marker.kind).toBe('before');
            expect(findDropTarget(rows, 41, TOP)?.marker.kind).toBe('into');
            expect(findDropTarget(rows, 49, TOP)?.marker.kind).toBe('into');
            expect(findDropTarget(rows, 51, TOP)?.marker.kind).toBe('after');
        });
    });

    describe('rows in a group', () => {
        // g (open) holds x and y; the dragged item is z, the last of the top.
        const rows = [
            group('g', 0, 0, { expanded: true, childCount: 2 }),
            leaf('x', 0, 30, 'g'),
            leaf('y', 1, 60, 'g'),
        ];
        const from = { parentId: null, index: 1 };

        it('is in the group of the row it is next to', () => {
            expect(findDropTarget(rows, 35, from)).toMatchObject({
                parentId: 'g',
                index: 0,
                marker: { kind: 'before', rowId: 'x' },
            });
            expect(findDropTarget(rows, 85, from)).toMatchObject({
                parentId: 'g',
                index: 2,
                marker: { kind: 'after', rowId: 'y' },
            });
        });

        it('counts the position without the item that is dragged, if it is in that group', () => {
            // x is dragged, down to after y: 2, one less for x.
            const dragged = [
                group('g', 0, 0, { expanded: true, childCount: 2 }),
                leaf('y', 1, 60, 'g'),
            ];

            expect(
                findDropTarget(dragged, 85, { parentId: 'g', index: 0 })
            ).toMatchObject({ parentId: 'g', index: 1 });
        });

        it('puts the item first in its own group over the group', () => {
            // y is dragged, onto its group.
            const dragged = [
                group('g', 0, 0, { expanded: true, childCount: 2 }),
                leaf('x', 0, 30, 'g'),
            ];

            expect(
                findDropTarget(dragged, 20, { parentId: 'g', index: 1 })
            ).toMatchObject({
                parentId: 'g',
                index: 0,
                marker: { kind: 'into' },
            });
        });
    });
});
