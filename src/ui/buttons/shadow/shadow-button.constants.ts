import * as ButtonConstants from '../base/button.constants';

const tagName = 'shadow-button-component';

/**
 * The classes inside the shadow root are the button's own; only the one on the
 * host is new.
 */
const CSS_CLASSES = {
    ...ButtonConstants.CSS_CLASSES,
    root: 'shadow-button-component',
} as const;

const { DEFAULT_LABEL, OBSERVED_ATTRIBUTES } = ButtonConstants;

export { tagName, CSS_CLASSES, DEFAULT_LABEL, OBSERVED_ATTRIBUTES };
