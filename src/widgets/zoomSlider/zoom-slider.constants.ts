const tagName = 'zoom-slider-component';

const CSS_CLASSES = {
    root: 'zoom-slider-component',
    input: 'zoom-slider__input',
} as const;

/** What the zoom slider says when the page does not say anything else. */
const DEFAULTS = {
    label: 'Map zoom control',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['label'] as const;

export { tagName, CSS_CLASSES, DEFAULTS, OBSERVED_ATTRIBUTES };
