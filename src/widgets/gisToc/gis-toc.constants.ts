const tagName = 'gis-toc-component';

const CSS_CLASSES = {
    root: 'gis-toc-component',
    list: 'gis-toc__list',
    row: 'gis-toc__row',
    icon: 'gis-toc__icon',
    switch: 'gis-toc__switch',
} as const;

/** Name of the event dispatched when the user presses a badge that is clickable. */
const BADGE_CLICK_EVENT = 'badgeclick';

/** Name of the event dispatched when the user turns a layer on or off. */
const VISIBLE_CHANGE_EVENT = 'visiblechange';

export { tagName, CSS_CLASSES, BADGE_CLICK_EVENT, VISIBLE_CHANGE_EVENT };
