const tagName = 'dropdown-component';

const CSS_CLASSES = {
    root: 'dropdown-component',
    list: 'dropdown__list',
    option: 'dropdown__option',
    active: 'is-active',
    /** A item that cannot be selected, such as a category heading. */
    unselectable: 'is-unselectable',
    /** On the host while the list is on the screen. */
    shown: 'is-shown',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['open', 'label'] as const;

/** Name of the event dispatched when the user picks an item. */
const ITEM_SELECT_EVENT = 'itemselect';

/** Name of the event dispatched when the active item changes. */
const ACTIVE_CHANGE_EVENT = 'activechange';

export {
    tagName,
    CSS_CLASSES,
    OBSERVED_ATTRIBUTES,
    ITEM_SELECT_EVENT,
    ACTIVE_CHANGE_EVENT,
};
