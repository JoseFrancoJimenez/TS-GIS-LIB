const tagName = 'overlay-component';

const CSS_CLASSES = {
    root: 'overlay-component',
    panel: 'overlay__panel',
    header: 'overlay__header',
    label: 'overlay__label',
    close: 'overlay__close',
    content: 'overlay__content',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['label', 'open'] as const;

/** Name of the event dispatched when the overlay opens or closes. */
const OPEN_CHANGE_EVENT = 'openchange';

export { tagName, CSS_CLASSES, OBSERVED_ATTRIBUTES, OPEN_CHANGE_EVENT };
