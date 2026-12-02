import type { FilterTexts } from './filter.types';

const tagName = 'filter-component';

const CSS_CLASSES = {
    root: 'filter-component',
    select: 'filter__select',
    controls: 'filter__controls',
    inputs: 'filter__inputs',
    inputGroup: 'filter__input-group',
    inputLabel: 'filter__input-label',
    input: 'filter__input',
    buttons: 'filter__buttons',
    active: 'filter__active',
    activeText: 'filter__active-text',
} as const;

/** Icons of the buttons (Font Awesome, as in the panel's close button). */
const ICONS = {
    apply: 'fa-solid fa-check',
    reset: 'fa-solid fa-rotate',
    remove: 'fa-solid fa-xmark',
} as const;

/** What the filter says when the page does not say anything else. */
const DEFAULT_TEXTS: FilterTexts = {
    itemLabel: 'Choose a layer to filter',
    itemPlaceholder: 'Choose a layer',
    lowerLabel: (unit) => (unit ? `Minimum value (${unit})` : 'Minimum value'),
    upperLabel: (unit) => (unit ? `Maximum value (${unit})` : 'Maximum value'),
    lowerInputTitle: 'Press Enter or click outside to apply the minimum value',
    upperInputTitle: 'Press Enter or click outside to apply the maximum value',
    apply: 'Apply',
    reset: 'Reset',
    activeHeading: 'Active filters',
    range: (lower, upper, unit) =>
        unit ? `${lower} to ${upper} ${unit}` : `${lower} to ${upper}`,
    removeTitle: (itemLabel) => `Remove the filter of ${itemLabel}`,
};

/** Name of the event dispatched when the user applies a filter, or removes one. */
const FILTER_CHANGE_EVENT = 'filterchange';

/** Name of the event dispatched when the user picks another item. */
const ITEM_CHANGE_EVENT = 'itemchange';

export {
    tagName,
    CSS_CLASSES,
    ICONS,
    DEFAULT_TEXTS,
    FILTER_CHANGE_EVENT,
    ITEM_CHANGE_EVENT,
};
