const tagName = 'button-component';

const CSS_CLASSES = {
    root: 'button-component',
    control: 'button__element',
    icon: 'button__icon',
    label: 'button__label',
} as const;

/** Accessible name used when a button has no text, title or aria-label. */
const DEFAULT_LABEL = 'Button';

/**
 * ARIA attributes forwarded from the host to the inner button. None by
 * default: subclasses that need some override `forwardedAria`.
 */
const FORWARDED_ARIA: readonly string[] = [];

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'title',
    'text',
    'icon',
    'disabled',
    'aria-label',
] as const;

export {
    tagName,
    CSS_CLASSES,
    DEFAULT_LABEL,
    FORWARDED_ARIA,
    OBSERVED_ATTRIBUTES,
};
