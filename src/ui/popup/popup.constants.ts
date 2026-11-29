const tagName = 'popup-component';

const CSS_CLASSES = {
    root: 'popup-component',
    panel: 'popup__panel',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['label', 'open', 'closable'] as const;

/** Name of the event dispatched when the popup opens or closes. */
const OPEN_CHANGE_EVENT = 'openchange';

/** Space, in pixels, kept between the popup and the edge of the viewport. */
const VIEWPORT_PADDING = 8;

export {
    tagName,
    CSS_CLASSES,
    OBSERVED_ATTRIBUTES,
    OPEN_CHANGE_EVENT,
    VIEWPORT_PADDING,
};
