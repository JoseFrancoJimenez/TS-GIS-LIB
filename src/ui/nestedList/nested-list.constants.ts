const tagName = 'nested-list-component';

const CSS_CLASSES = {
    root: 'nested-list-component',
    children: 'nested-list__children',
    leaf: 'nested-list__leaf',
    group: 'nested-list__group',
    header: 'nested-list__header',
    disclosure: 'nested-list__disclosure',
    twisty: 'nested-list__twisty',
    label: 'nested-list__label',
    extras: 'nested-list__extras',
} as const;

/** Prefix of the ids the groups' lists get, for the buttons to point to. */
const CHILDREN_ID_PREFIX = 'nested-list-children';

/** Name of the event dispatched when the user expands or collapses a group. */
const EXPAND_CHANGE_EVENT = 'expandchange';

export { tagName, CSS_CLASSES, CHILDREN_ID_PREFIX, EXPAND_CHANGE_EVENT };
