const tagName = 'toolbox-component';

const CSS_CLASSES = {
    root: 'toolbox-component',
    toolbar: 'toolbox__toolbar',
    panelAnchor: 'toolbox__panel-anchor',
    panel: 'toolbox__panel',
    tool: 'toolbox__tool',
} as const;

/** Attributes that trigger `attributeChangedCallback`. */
const OBSERVED_ATTRIBUTES = ['active', 'orientation', 'label'] as const;

/** Name of the event dispatched when the active tool changes. */
const TOOL_CHANGE_EVENT = 'toolchange';

/** Name of the event dispatched when the button of a tool is clicked. */
const TOOL_CLICK_EVENT = 'toolclick';

export {
    tagName,
    CSS_CLASSES,
    OBSERVED_ATTRIBUTES,
    TOOL_CHANGE_EVENT,
    TOOL_CLICK_EVENT,
};
