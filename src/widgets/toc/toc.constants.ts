const tagName = 'toc-component';

const CSS_CLASSES = {
    root: 'toc-component',
    list: 'toc__list',
    row: 'toc__row',
    icon: 'toc__icon',
    badges: 'toc__badges',
    badge: 'toc__badge',
    badgeButton: 'toc__badge-button',
    switch: 'toc__switch',
    controls: 'toc__controls',
    handle: 'toc__handle',
    move: 'toc__move',
    indicator: 'toc__drop-indicator',
    /** On the host while an item is being dragged. */
    dragging: 'is-dragging',
    /** On the row of the item that is being dragged. */
    dragged: 'is-dragged',
    /** On the row of the item that the user moved last. */
    moved: 'is-moved',
} as const;

/** Icons of the handle and the two buttons (Font Awesome, as in the panel). */
const ICONS = {
    handle: 'fa-solid fa-grip-vertical',
    up: 'fa-solid fa-chevron-up',
    down: 'fa-solid fa-chevron-down',
} as const;

/** What the toc says when the page does not say anything else. */
const DEFAULTS = {
    moveUpLabel: 'Move up',
    moveDownLabel: 'Move down',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['move-up-label', 'move-down-label'] as const;

/** Name of the event dispatched when the user presses a badge that is clickable. */
const BADGE_CLICK_EVENT = 'badgeclick';

/** Name of the event dispatched when the user turns a layer on or off. */
const VISIBLE_CHANGE_EVENT = 'visiblechange';

/** Name of the event dispatched when the user moves an item. */
const ORDER_CHANGE_EVENT = 'orderchange';

export {
    tagName,
    CSS_CLASSES,
    ICONS,
    DEFAULTS,
    OBSERVED_ATTRIBUTES,
    BADGE_CLICK_EVENT,
    VISIBLE_CHANGE_EVENT,
    ORDER_CHANGE_EVENT,
};
