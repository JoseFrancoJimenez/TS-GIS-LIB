const tagName = 'location-search-component';

/** What the location search uses when the page does not set it. */
const DEFAULTS = {
    /** Characters it takes to search: the service answers too much with less. */
    minLength: 3,
    label: 'Location search box',
    placeholder: 'Enter the name of a place…',
    errorText: 'Search is currently unavailable.',
} as const;

const WARNINGS = {
    noMap: `<${tagName}> has no map to move to the place that was picked: set its "map" property.`,
    noSource: `<${tagName}> has no source to search places with: set its "source" property.`,
} as const;

export { tagName, DEFAULTS, WARNINGS };
