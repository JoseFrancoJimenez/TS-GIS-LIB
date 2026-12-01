const tagName = 'zoom-control-component';

const CSS_CLASSES = {
    root: 'zoom-control-component',
    button: 'zoom-control__button',
    slider: 'zoom-control__slider',
} as const;

/** Icons of the two buttons (Font Awesome, as in the panel). */
const ICONS = {
    zoomIn: 'fa-solid fa-plus',
    zoomOut: 'fa-solid fa-minus',
} as const;

/** What the zoom control says when the page does not say anything else. */
const DEFAULTS = {
    label: 'Map zoom control',
    zoomInLabel: 'Zoom in',
    zoomOutLabel: 'Zoom out',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'slider',
    'label',
    'zoom-in-label',
    'zoom-out-label',
] as const;

export { tagName, CSS_CLASSES, ICONS, DEFAULTS, OBSERVED_ATTRIBUTES };
