import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';

/**
 * An item that holds no others. Its `label` is optional: without it the row
 * shows only what `renderLeaf` draws.
 */
interface NestedListLeaf {
    /** Unique among all the items: it is how the list tells them apart. */
    id: string;
    label?: string;
}

/**
 * An item that holds others, and that can be expanded and collapsed. It has a
 * `label` always: it is the name of the button that does it.
 */
interface NestedListGroup {
    /** Unique among all the items: it is how the list tells them apart. */
    id: string;
    label: string;
    children: readonly NestedListItem[];
}

type NestedListItem = NestedListLeaf | NestedListGroup;

/**
 * Draws what goes after the label of an item: a string is shown as text (never
 * parsed as HTML), a node is put in the row as it is, `null` draws nothing.
 */
type NestedListRender<T extends NestedListItem> = (
    item: T
) => Node | string | null;

/**
 * Where an item is: the group it is in (`null` for the top of the list) and its
 * position there, counted from 0.
 */
interface NestedListPosition {
    parentId: string | null;
    index: number;
}

/** Payload of the `expandchange` event. */
type NestedListExpandChangeDetail = { id: string; expanded: boolean };

/**
 * DOM elements managed by the NestedList component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface NestedListElements extends ElemsRecord {
    list: HTMLElement;
}

/** What the list keeps of a group it drew, to change it without drawing again. */
interface GroupRow {
    header: HTMLElement;
    button: Button;
    children: HTMLElement;
}

export type {
    NestedListLeaf,
    NestedListGroup,
    NestedListItem,
    NestedListRender,
    NestedListPosition,
    NestedListExpandChangeDetail,
    NestedListElements,
    GroupRow,
};
