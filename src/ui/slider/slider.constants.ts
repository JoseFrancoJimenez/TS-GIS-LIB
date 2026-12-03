const tagName = 'slider-component';

const CSS_CLASSES = {
    root: 'slider-component',
    rail: 'slider__rail',
    track: 'slider__track',
    gradient: 'slider__gradient',
    range: 'slider__range',
    lowerRange: 'slider__range--lower',
    upperRange: 'slider__range--upper',
    /** On the range of the thumb the user used last: it is above the other. */
    activeRange: 'slider__range--active',
} as const;

/** What the slider uses when the page does not set it. */
const DEFAULTS = {
    min: 0,
    max: 100,
    step: 1,
    thumbs: 'upper',
    lowerLabel: 'Minimum value',
    upperLabel: 'Maximum value',
} as const;

/**
 * The decimals a value that comes from a click on the track keeps, which hides
 * the error of the float (`0 + 3 * 0.1` is 0.30000000000000004). A `step` below
 * 0.01 is not supported.
 */
const VALUE_DECIMALS = 2;

/** The attributes that say where the thumbs are and what they can reach. */
const VALUE_ATTRIBUTES = [
    'min',
    'max',
    'step',
    'lower-value',
    'upper-value',
] as const;

/** The attributes that are the names of the thumbs. */
const TEXT_ATTRIBUTES = ['lower-label', 'upper-label'] as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    ...VALUE_ATTRIBUTES,
    ...TEXT_ATTRIBUTES,
    'thumbs',
    'disabled',
] as const;

/** Name of the event dispatched when the user moves a thumb. */
const VALUE_CHANGE_EVENT = 'valuechange';

export {
    tagName,
    CSS_CLASSES,
    DEFAULTS,
    VALUE_DECIMALS,
    VALUE_ATTRIBUTES,
    TEXT_ATTRIBUTES,
    OBSERVED_ATTRIBUTES,
    VALUE_CHANGE_EVENT,
};
