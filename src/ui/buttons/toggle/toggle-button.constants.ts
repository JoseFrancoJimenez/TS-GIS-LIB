import * as ButtonConstants from '../base/button.constants';

const tagName = 'toggle-button-component';

/** Attributes that trigger `attributeChangedCallback`: the button's plus `pressed`. */
const OBSERVED_ATTRIBUTES = [
    ...ButtonConstants.OBSERVED_ATTRIBUTES,
    'pressed',
] as const;

/** Name of the event dispatched when the user flips the button. */
const CHANGE_EVENT = 'change';

export { tagName, OBSERVED_ATTRIBUTES, CHANGE_EVENT };
