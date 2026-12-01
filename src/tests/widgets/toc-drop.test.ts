import { describe, expect, it } from 'vitest';
import { findDropTarget } from '@/widgets/toc/toc.drop';
import type { DropRow } from '@/widgets/toc/toc.types';

/** A sibling, `height` high (30 by default). */
const row = (id: string, index: number, top: number, height = 30): DropRow => ({
    id,
    index,
    top,
    bottom: top + height,
});

const TOP = { parentId: null, index: 0 };

describe('findDropTarget', () => {
    it('finds nothing when the dragged item has no siblings', () => {
        expect(findDropTarget([], 10, TOP)).toBeNull();
    });

    describe('over a sibling', () => {
        // The dragged item is the first one, at 0-30: it is not in the siblings.
        const siblings = [row('b', 1, 30), row('c', 2, 60)];

        it('is before it in its upper half, and after it in its lower half', () => {
            expect(findDropTarget(siblings, 40, TOP)?.marker).toEqual({
                kind: 'before',
                rowId: 'b',
            });
            expect(findDropTarget(siblings, 50, TOP)?.marker).toEqual({
                kind: 'after',
                rowId: 'b',
            });
        });

        it('is after it from the middle of it', () => {
            expect(findDropTarget(siblings, 45, TOP)?.marker).toEqual({
                kind: 'after',
                rowId: 'b',
            });
        });

        it('belongs to a row from its top, and not from its bottom', () => {
            expect(findDropTarget(siblings, 30, TOP)?.marker).toEqual({
                kind: 'before',
                rowId: 'b',
            });
            expect(findDropTarget(siblings, 60, TOP)?.marker).toEqual({
                kind: 'before',
                rowId: 'c',
            });
        });

        it('goes in the group of the item that is dragged, whichever it is', () => {
            expect(findDropTarget(siblings, 40, TOP)?.parentId).toBeNull();
            expect(
                findDropTarget(siblings, 40, { parentId: 'g', index: 0 })
                    ?.parentId
            ).toBe('g');
        });

        it('splits a tall sibling, such as a group that is open, in two halves', () => {
            const tall = [row('g', 1, 30, 120)];

            // 30-150: the upper half is up to 90.
            expect(findDropTarget(tall, 89, TOP)?.marker.kind).toBe('before');
            expect(findDropTarget(tall, 91, TOP)?.marker.kind).toBe('after');
        });
    });

    describe('the position', () => {
        const siblings = [row('b', 1, 30), row('c', 2, 60)];

        it('does not count the dragged item, if it was before the place', () => {
            // Before b, after the dragged item that was before b: 0.
            expect(findDropTarget(siblings, 40, TOP)?.index).toBe(0);
            // After b: 2, and one less for the dragged item that was before.
            expect(findDropTarget(siblings, 50, TOP)?.index).toBe(1);
            expect(findDropTarget(siblings, 80, TOP)?.index).toBe(2);
        });

        it('is the place as it is if the dragged item is after it', () => {
            const from = { parentId: null, index: 2 };

            expect(findDropTarget(siblings, 40, from)?.index).toBe(1);
            expect(findDropTarget(siblings, 50, from)?.index).toBe(2);
        });

        it('does not count it when the place is where the dragged item is', () => {
            // The dragged item is second: after the first one is where it is.
            const around = [row('a', 0, 0), row('c', 2, 60)];
            const from = { parentId: null, index: 1 };

            expect(findDropTarget(around, 20, from)).toMatchObject({
                parentId: null,
                index: 1,
            });
        });
    });

    describe('beyond the siblings', () => {
        const siblings = [row('b', 1, 30), row('c', 2, 60)];

        it('is before the first one over it', () => {
            expect(findDropTarget(siblings, -20, TOP)).toEqual({
                parentId: null,
                index: 0,
                marker: { kind: 'before', rowId: 'b' },
            });
        });

        it('is after the last one under it: the end of the group', () => {
            expect(findDropTarget(siblings, 90, TOP)).toEqual({
                parentId: null,
                index: 2,
                marker: { kind: 'after', rowId: 'c' },
            });
            expect(findDropTarget(siblings, 500, TOP)?.marker).toEqual({
                kind: 'after',
                rowId: 'c',
            });
        });

        it('is the end of its own group, not of the list, for an item in a group', () => {
            // The dragged item is the first of two in `g`: the other one is c.
            const from = { parentId: 'g', index: 0 };

            expect(findDropTarget([row('c', 1, 60)], 500, from)).toEqual({
                parentId: 'g',
                index: 1,
                marker: { kind: 'after', rowId: 'c' },
            });
        });
    });

    describe('nowhere', () => {
        it('is where the item that is dragged is, between its siblings', () => {
            // The dragged item was between a and c, at 30-60.
            const around = [row('a', 0, 0), row('c', 2, 60)];

            expect(
                findDropTarget(around, 45, { parentId: null, index: 1 })
            ).toBeNull();
        });
    });
});
