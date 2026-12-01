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
    inputs: 'slider__inputs',
    inputGroup: 'slider__input-group',
    inputLabel: 'slider__input-label',
    input: 'slider__input',
    reset: 'slider__reset',
} as const;

/** Icon of the reset button (Font Awesome, as in the panel's close button). */
const RESET_ICON = 'fa-solid fa-rotate';

/** What the slider uses when the page does not set it. */
const DEFAULTS = {
    min: 0,
    max: 100,
    step: 1,
    lowerLabel: 'Minimum value',
    upperLabel: 'Maximum value',
    lowerInputTitle: 'Press Enter or click outside to apply the minimum value',
    upperInputTitle: 'Press Enter or click outside to apply the maximum value',
    resetLabel: 'Reset',
    resetTitle: 'Reset slider',
} as const;

/** The attributes that say where the thumbs are and what they can reach. */
const VALUE_ATTRIBUTES = [
    'min',
    'max',
    'step',
    'lower-value',
    'upper-value',
] as const;

/** The attributes that are a text the slider shows or names its parts with. */
const TEXT_ATTRIBUTES = [
    'lower-label',
    'upper-label',
    'lower-input-title',
    'upper-input-title',
    'reset-label',
    'reset-title',
] as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    ...VALUE_ATTRIBUTES,
    ...TEXT_ATTRIBUTES,
    'gradient',
] as const;

/** Name of the event dispatched when the user moves a thumb or resets the slider. */
const VALUE_CHANGE_EVENT = 'valuechange';

export {
    tagName,
    CSS_CLASSES,
    RESET_ICON,
    DEFAULTS,
    VALUE_ATTRIBUTES,
    TEXT_ATTRIBUTES,
    OBSERVED_ATTRIBUTES,
    VALUE_CHANGE_EVENT,
};
