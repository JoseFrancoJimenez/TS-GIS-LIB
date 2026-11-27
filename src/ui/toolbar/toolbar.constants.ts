const tagName = 'toolbar-component';

const CSS_CLASSES = {
    root: 'toolbar-component',
    items: 'toolbar__items',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['orientation', 'label'] as const;

/** What an item offers to the keyboard: the first match inside each item. */
const FOCUSABLE_SELECTOR = [
    'button:not(:disabled)',
    'a[href]',
    'input:not(:disabled)',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
].join(',');

/** Controls where the arrow keys type or choose instead of moving focus. */
const ARROW_KEYS_OWNERS_SELECTOR = 'input, textarea, select';

export {
    tagName,
    CSS_CLASSES,
    OBSERVED_ATTRIBUTES,
    FOCUSABLE_SELECTOR,
    ARROW_KEYS_OWNERS_SELECTOR,
};
