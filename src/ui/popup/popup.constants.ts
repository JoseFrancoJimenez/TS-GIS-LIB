const tagName = 'popup-component';

const CSS_CLASSES = {
    root: 'popup-component',
    panel: 'popup__panel',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['label', 'open', 'closable', 'movable'] as const;

/** The handle that moves the popup, when it is `movable`. */
const DRAG_HANDLE = {
    icon: 'fa-solid fa-grip-vertical',
    title: 'Move',
} as const;

/** Name of the event dispatched when the popup opens or closes. */
const OPEN_CHANGE_EVENT = 'openchange';

/** Space, in pixels, kept between the popup and the edge of the viewport. */
const VIEWPORT_PADDING = 8;

export {
    tagName,
    CSS_CLASSES,
    OBSERVED_ATTRIBUTES,
    DRAG_HANDLE,
    OPEN_CHANGE_EVENT,
    VIEWPORT_PADDING,
};
