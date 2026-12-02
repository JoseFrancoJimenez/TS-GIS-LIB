import type { ElemsRecord } from '@/components';
import type { Badge } from '@/ui/badges';
import type { NestedList } from '@/ui/nestedList';

/** A layer: what the toc turns on and off. */
interface GisTocLayer {
    /** Unique among all the items: it is how the toc and its events name it. */
    id: string;
    label: string;
    /** Whether it is on. On unless it says `false`. */
    visible?: boolean;
    /** Whether the user cannot turn it on or off (a layer that failed to load, say). */
    disabled?: boolean;
    /** Marks drawn after its switch, in this order. The `id` of each is unique among the layer's badges. */
    badges?: readonly Badge[];
    /** The classes of an icon (Font Awesome) drawn before the switch. It is decoration. */
    icon?: string;
}

/** A group of layers, and of other groups, which the user opens and closes. */
interface GisTocGroup {
    /** Unique among all the items: it is how the toc and its events name it. */
    id: string;
    label: string;
    children: readonly GisTocItem[];
    /** Whether it starts open (it does unless `false`). It only counts when the group is new to the toc. */
    expanded?: boolean;
}

type GisTocItem = GisTocLayer | GisTocGroup;

/** Payload of the `badgeclick` event: the layer, and the badge that was pressed. */
type GisTocBadgeClickDetail = { id: string; badgeId: string };

/** Payload of the `visiblechange` event. */
type GisTocVisibleChangeDetail = { id: string; visible: boolean };

/**
 * DOM elements managed by the GisToc component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface GisTocElements extends ElemsRecord {
    list: NestedList;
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

export type {
    GisTocLayer,
    GisTocGroup,
    GisTocItem,
    GisTocBadgeClickDetail,
    GisTocVisibleChangeDetail,
    GisTocElements,
    ItemRecord,
};
