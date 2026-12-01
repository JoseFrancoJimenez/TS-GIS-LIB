import type { ElemsRecord } from '@/components';
import type { NestedList } from '@/ui/nestedList';

/** How a badge looks: its colour says how much it matters. */
type TocTone = 'info' | 'warning' | 'error';

/**
 * A mark on a layer that says something about it, as an icon with a name. The
 * toc does not know what it is for: the page decides what a layer is marked
 * with, and says it in its own words.
 */
interface TocBadge {
    /** Unique among the badges of a layer: how the page changes or removes it. */
    id: string;
    /** The classes of a Font Awesome icon, as in the button. */
    icon: string;
    /**
     * What the badge says: the name of the icon for assistive technology, and
     * its tooltip. The page gives it, in its language.
     */
    label: string;
    /** Its colour. Without one, the colour of the text, a little dimmed. */
    tone?: TocTone;
    /**
     * Whether the user can press it: it is a button, and the toc dispatches
     * `badgeclick` when it is pressed. What that does is up to the page. A badge
     * that is not clickable is only an image.
     */
    clickable?: boolean;
}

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
    badges?: readonly TocBadge[];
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

export type {
    TocTone,
    TocBadge,
    TocLayer,
    TocGroup,
    TocItem,
    TocBadgeClickDetail,
    TocVisibleChangeDetail,
    TocOrderChangeDetail,
    TocElements,
};
