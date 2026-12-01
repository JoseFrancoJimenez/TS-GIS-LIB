import type { ElemsRecord } from '@/components';
import type { Badge } from '@/ui/badges';
import type { Button } from '@/ui/buttons';
import type { NestedList, NestedListPosition } from '@/ui/nestedList';

/** A layer: what the toc turns on and off. */
interface TocLayer {
    /** Unique among all the items: it is how the toc and its events name it. */
    id: string;
    label: string;
    /** Whether it is on. On unless it says `false`. */
    visible?: boolean;
    /** Whether the user cannot turn it on or off, such as a layer that failed to load. */
    disabled?: boolean;
    /**
     * What the page says of the layer: marks drawn after its switch, in this
     * order, such as one that says it is filtered or that it failed to load. The
     * `id` of each is unique among the badges of the layer.
     */
    badges?: readonly Badge[];
    /**
     * The classes of an icon (Font Awesome, as in the button) drawn before the
     * switch, to say what kind of layer it is. It is decoration: the label says
     * it all, so the icon is hidden from assistive technology.
     */
    icon?: string;
}

/** A group of layers, and of other groups, which the user opens and closes. */
interface TocGroup {
    /** Unique among all the items: it is how the toc and its events name it. */
    id: string;
    label: string;
    children: readonly TocItem[];
    /**
     * Whether it starts open. It does unless it says `false`. It only counts
     * when the group is new to the toc: one that was already there, when the
     * items are given again, stays as the user left it.
     */
    expanded?: boolean;
}

type TocItem = TocLayer | TocGroup;

/** Payload of the `badgeclick` event: the layer, and the badge that was pressed. */
type TocBadgeClickDetail = { id: string; badgeId: string };

/** Payload of the `visiblechange` event. */
type TocVisibleChangeDetail = { id: string; visible: boolean };

/**
 * Payload of the `orderchange` event: the item that was moved, the group it is
 * in now (`null` for the top of the list) and its position there, and the ids
 * of all the layers in the order the toc shows them, from the top.
 */
type TocOrderChangeDetail = {
    id: string;
    parentId: string | null;
    index: number;
    order: string[];
};

/**
 * DOM elements managed by the Toc component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface TocElements extends ElemsRecord {
    list: NestedList;
    indicator: HTMLElement;
}

/** What the toc knows of an item, by its id. */
interface ItemRecord {
    label: string;
    isGroup: boolean;
    /** Layers only. */
    visible: boolean;
    disabled: boolean;
    /** What the page says of it: its badges, in order. */
    badges: Badge[];
    /** The classes of its icon, or `''` for a layer with none. */
    icon: string;
}

/** The two buttons that move an item, to keep them right after each move. */
interface MoveButtons {
    up: Button;
    down: Button;
}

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

/** What only exists while an item is being dragged. */
interface Drag {
    id: string;
    /** The `<li>` of the item, dimmed while it is dragged. */
    row: HTMLElement | null;
    /** Where it would go if the pointer was let go now. */
    target: DropTarget | null;
    abort: AbortController;
}

export type {
    TocLayer,
    TocGroup,
    TocItem,
    TocBadgeClickDetail,
    TocVisibleChangeDetail,
    TocOrderChangeDetail,
    TocElements,
    ItemRecord,
    MoveButtons,
    DropRow,
    DropMarker,
    DropTarget,
    Drag,
};
