import * as ButtonConstants from '../base/button.constants';

const tagName = 'drag-button-component';

/** Pixels the keyboard moves the target per key press, and with Shift held. */
const KEY_STEP = 10;
const KEY_STEP_LARGE = 50;

/** Arrow keys and the direction each one moves the target in. */
const KEY_DIRECTIONS: Readonly<Record<string, readonly [number, number]>> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

/** Attributes that trigger `attributeChangedCallback`: the button's plus `target`. */
const OBSERVED_ATTRIBUTES = [
    ...ButtonConstants.OBSERVED_ATTRIBUTES,
    'target',
] as const;

const WARNINGS = {
    targetNotFound: (selector: string): string =>
        selector
            ? `<${tagName}> "target" is "${selector}", but no ancestor matches it.`
            : `<${tagName}> has no parent element to move.`,
} as const;

export {
    tagName,
    KEY_STEP,
    KEY_STEP_LARGE,
    KEY_DIRECTIONS,
    OBSERVED_ATTRIBUTES,
    WARNINGS,
};
