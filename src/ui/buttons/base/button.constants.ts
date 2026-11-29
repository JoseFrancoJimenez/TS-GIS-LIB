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
 * ARIA attributes forwarded from the host to the inner button. The host is not
 * the control, so a state such as `aria-expanded` has to be on the real button
 * to mean anything to assistive technology.
 */
const FORWARDED_ARIA = ['aria-expanded', 'aria-controls'] as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'title',
    'text',
    'icon',
    'disabled',
    'aria-label',
    ...FORWARDED_ARIA,
] as const;

export {
    tagName,
    CSS_CLASSES,
    DEFAULT_LABEL,
    FORWARDED_ARIA,
    OBSERVED_ATTRIBUTES,
};
