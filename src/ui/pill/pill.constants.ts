const tagName = 'pill-component';

const CSS_CLASSES = {
    root: 'pill-component',
    content: 'pill__content',
    body: 'pill__body',
    collapse: 'pill__collapse',
    toggle: 'pill__toggle',
} as const;

/** Icon of the collapse button (Font Awesome, as in the panel's close button). */
const COLLAPSE_ICON = 'fa-solid fa-xmark';

/** What the pill uses when the page does not set it. */
const DEFAULTS = {
    /** Accessible name of the collapse button. */
    collapseLabel: 'Collapse',
    /** Accessible name of the pill when it has neither `expand-label` nor `text`. */
    expandLabel: 'Expand',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'text',
    'expanded',
    'expand-label',
    'collapse-label',
] as const;

/** Name of the event dispatched when the pill expands or collapses. */
const EXPANDED_CHANGE_EVENT = 'expandedchange';

export {
    tagName,
    CSS_CLASSES,
    COLLAPSE_ICON,
    DEFAULTS,
    OBSERVED_ATTRIBUTES,
    EXPANDED_CHANGE_EVENT,
};
