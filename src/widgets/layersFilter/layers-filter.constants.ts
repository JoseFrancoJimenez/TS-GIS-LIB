import type { LayersFilterTexts } from './layers-filter.types';

const tagName = 'layers-filter-component';

const CSS_CLASSES = {
    root: 'layers-filter-component',
    select: 'layers-filter__select',
    controls: 'layers-filter__controls',
    inputs: 'layers-filter__inputs',
    inputGroup: 'layers-filter__input-group',
    inputLabel: 'layers-filter__input-label',
    input: 'layers-filter__input',
    buttons: 'layers-filter__buttons',
    active: 'layers-filter__active',
    activeItem: 'layers-filter__active-item',
    activeText: 'layers-filter__active-text',
} as const;

/** Icons of the buttons (Font Awesome, as in the panel's close button). */
const ICONS = {
    apply: 'fa-solid fa-check',
    reset: 'fa-solid fa-rotate',
    remove: 'fa-solid fa-xmark',
} as const;

/** What the filter says when the page does not say anything else. */
const DEFAULT_TEXTS: LayersFilterTexts = {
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
