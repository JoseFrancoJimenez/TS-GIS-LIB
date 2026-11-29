const tagName = 'loading-indicator-component';

const CSS_CLASSES = {
    root: 'loading-indicator-component',
    card: 'loading-indicator__card',
    label: 'loading-indicator__label',
    icon: 'loading-indicator__icon',
    spinner: 'loading-indicator__spinner',
    status: 'loading-indicator__status',
} as const;

/** What the indicator says when the page gives it no `label`. */
const DEFAULT_LABEL = 'Loading';

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['loading', 'label', 'icon'] as const;

export { tagName, CSS_CLASSES, DEFAULT_LABEL, OBSERVED_ATTRIBUTES };
