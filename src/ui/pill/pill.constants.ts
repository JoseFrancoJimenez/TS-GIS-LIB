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

/** Accessible name of the collapse button when the page gives none. */
const DEFAULT_COLLAPSE_LABEL = 'Collapse';

/** Accessible name of the pill when it has neither `expand-label` nor `text`. */
const DEFAULT_EXPAND_LABEL = 'Expand';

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
    DEFAULT_COLLAPSE_LABEL,
    DEFAULT_EXPAND_LABEL,
    OBSERVED_ATTRIBUTES,
    EXPANDED_CHANGE_EVENT,
};
