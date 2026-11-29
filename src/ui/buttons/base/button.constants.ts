const tagName = 'button-component';

const CSS_CLASSES = {
    root: 'button-component',
    control: 'button__element',
    icon: 'button__icon',
    label: 'button__label',
} as const;

/** Accessible name used when a button has no text, title or aria-label. */
const DEFAULT_LABEL = 'Button';

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'title',
    'text',
    'icon',
    'disabled',
    'aria-label',
] as const;

export { tagName, CSS_CLASSES, DEFAULT_LABEL, OBSERVED_ATTRIBUTES };
