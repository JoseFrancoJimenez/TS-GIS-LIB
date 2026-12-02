const tagName = 'select-component';

const CSS_CLASSES = {
    root: 'select-component',
    field: 'select__field',
    input: 'select__input',
    chevron: 'select__chevron',
    dropdown: 'select__dropdown',
    /** On the host while the list is on the screen. */
    open: 'is-open',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'placeholder',
    'label',
    'disabled',
    'flip',
] as const;

/** Name of the event dispatched when the user picks another item. */
const VALUE_CHANGE_EVENT = 'valuechange';

export { tagName, CSS_CLASSES, OBSERVED_ATTRIBUTES, VALUE_CHANGE_EVENT };
