const tagName = 'panel-component';

const CSS_CLASSES = {
    root: 'panel-component',
    body: 'panel__body',
    header: 'panel__header',
    label: 'panel__label',
    actions: 'panel__actions',
    close: 'panel__close',
    content: 'panel__content',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['label', 'open', 'closable'] as const;

/** Name of the event dispatched when the panel opens or closes. */
const OPEN_CHANGE_EVENT = 'openchange';

export { tagName, CSS_CLASSES, OBSERVED_ATTRIBUTES, OPEN_CHANGE_EVENT };
