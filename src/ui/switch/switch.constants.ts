const tagName = 'switch-component';

const CSS_CLASSES = {
    root: 'switch-component',
    element: 'switch__element',
    control: 'switch__input',
    track: 'switch__track',
    label: 'switch__label',
} as const;

/** Accessible name used when a switch has no text, title or aria-label. */
const DEFAULT_LABEL = 'Switch';

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'title',
    'text',
    'checked',
    'disabled',
    'aria-label',
] as const;

export { tagName, CSS_CLASSES, DEFAULT_LABEL, OBSERVED_ATTRIBUTES };
