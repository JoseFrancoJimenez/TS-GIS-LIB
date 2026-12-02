const tagName = 'legend-component';

const CSS_CLASSES = {
    root: 'legend-component',
    layer: 'legend__layer',
    summary: 'legend__summary',
    icon: 'legend__icon',
    label: 'legend__label',
    body: 'legend__body',
    sublabel: 'legend__sublabel',
    entries: 'legend__entries',
    image: 'legend__image',
    entry: 'legend__entry',
    symbol: 'legend__symbol',
    swatch: 'legend__swatch',
    text: 'legend__text',
    entryLabel: 'legend__entry-label',
    entrySublabel: 'legend__entry-sublabel',
} as const;

/** Name of the event dispatched when the user presses a badge that is clickable. */
const BADGE_CLICK_EVENT = 'badgeclick';

export { tagName, CSS_CLASSES, BADGE_CLICK_EVENT };
