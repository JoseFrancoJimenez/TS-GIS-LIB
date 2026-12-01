const tagName = 'badges-component';

const CSS_CLASSES = {
    root: 'badges-component',
    badge: 'badges__badge',
    button: 'badges__button',
} as const;

/** Name of the event dispatched when the user presses a badge that is clickable. */
const BADGE_CLICK_EVENT = 'badgeclick';

export { tagName, CSS_CLASSES, BADGE_CLICK_EVENT };
