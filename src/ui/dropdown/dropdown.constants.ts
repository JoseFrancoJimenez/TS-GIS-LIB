const tagName = 'dropdown-component';

const CSS_CLASSES = {
    root: 'dropdown-component',
    list: 'dropdown__list',
    option: 'dropdown__option',
    /** A line of text shown in place of the list. */
    message: 'dropdown__message',
    active: 'is-active',
    /** A heading: an item that is not an option, the label of a group. */
    heading: 'dropdown__heading',
    /** A heading and the options that follow it, up to the next heading. */
    group: 'dropdown__group',
    /** On the host while the list is on the screen. */
    shown: 'is-shown',
    /** On the host while the list is above its anchor, not under it. */
    above: 'is-above',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['open', 'label', 'flip'] as const;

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
