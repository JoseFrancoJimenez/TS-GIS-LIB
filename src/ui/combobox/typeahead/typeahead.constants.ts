const tagName = 'typeahead-component';

const CSS_CLASSES = {
    root: 'typeahead-component',
    field: 'typeahead__field',
    input: 'typeahead__input',
    dropdown: 'typeahead__dropdown',
    /** For screen readers only: says what a search found when it found nothing. */
    status: 'typeahead__status',
    /** On the host after a search that failed. */
    failed: 'is-failed',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = [
    'placeholder',
    'label',
    'disabled',
    'debounce',
    'min-length',
    'empty-text',
    'loading-text',
    'error-text',
    'flip',
] as const;

/** What the component uses when the page does not set it. */
const DEFAULTS = {
    /** Milliseconds the user has to stop typing before a search starts. */
    debounce: 300,
    /** Characters it takes to search. */
    minLength: 1,
    emptyText: 'No matches',
    loadingText: 'Searching…',
    errorText: 'The search failed',
} as const;

/** Name of the event dispatched when the user picks an item. */
const VALUE_CHANGE_EVENT = 'valuechange';

/** Name of the event dispatched when a search fails. */
const SEARCH_ERROR_EVENT = 'searcherror';

export {
    tagName,
    CSS_CLASSES,
    OBSERVED_ATTRIBUTES,
    DEFAULTS,
    VALUE_CHANGE_EVENT,
    SEARCH_ERROR_EVENT,
};
