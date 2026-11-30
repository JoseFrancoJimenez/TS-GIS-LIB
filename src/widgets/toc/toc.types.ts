import type { ElemsRecord } from '@/components';
import type { NestedList } from '@/ui/nestedList';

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

export type {
    TocLayer,
    TocGroup,
    TocItem,
    TocVisibleChangeDetail,
    TocOrderChangeDetail,
    TocElements,
};
