import * as ButtonConstants from '../base/button.constants';

const tagName = 'disclosure-button-component';

/** ARIA attributes forwarded from the host to the inner button. */
const FORWARDED_ARIA = ['aria-expanded', 'aria-controls'] as const;

/** Attributes that trigger `attributeChangedCallback`: the button's plus the forwarded ARIA ones. */
const OBSERVED_ATTRIBUTES = [
    ...ButtonConstants.OBSERVED_ATTRIBUTES,
    ...FORWARDED_ARIA,
] as const;

const WARNINGS = {
    missingControls: `<${tagName}> has no "aria-controls" attribute: it cannot show or hide anything.`,
    targetNotFound: (ids: string): string =>
        `<${tagName}> "aria-controls" points to "${ids}", but no element with that id was found.`,
} as const;

export { tagName, FORWARDED_ARIA, OBSERVED_ATTRIBUTES, WARNINGS };
