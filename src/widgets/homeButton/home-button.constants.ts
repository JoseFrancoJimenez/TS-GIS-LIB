const tagName = 'home-button-component';

/** What the home button uses when the page does not set it. */
const DEFAULTS = {
    icon: 'fa-solid fa-house',
    title: 'Home',
} as const;

const WARNINGS = {
    noMap: `<${tagName}> has no map to send home: set its "map" property.`,
} as const;

export { tagName, DEFAULTS, WARNINGS };
