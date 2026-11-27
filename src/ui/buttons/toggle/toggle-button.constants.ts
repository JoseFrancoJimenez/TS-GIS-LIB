import * as ButtonConstants from '../base/button.constants';

const tagName = 'toggle-button-component';

/** Attributes that trigger `attributeChangedCallback`: the button's plus `pressed`. */
const OBSERVED_ATTRIBUTES = [
    ...ButtonConstants.OBSERVED_ATTRIBUTES,
    'pressed',
] as const;

export { tagName, OBSERVED_ATTRIBUTES };
