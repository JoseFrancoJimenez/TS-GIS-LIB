const tagName = 'toc-component';

const CSS_CLASSES = {
    root: 'toc-component',
    list: 'toc__list',
    row: 'toc__row',
    icon: 'toc__icon',
    switch: 'toc__switch',
} as const;

/** Name of the event dispatched when the user presses a badge that is clickable. */
const BADGE_CLICK_EVENT = 'badgeclick';

/** Name of the event dispatched when the user turns a layer on or off. */
const VISIBLE_CHANGE_EVENT = 'visiblechange';

export { tagName, CSS_CLASSES, BADGE_CLICK_EVENT, VISIBLE_CHANGE_EVENT };
