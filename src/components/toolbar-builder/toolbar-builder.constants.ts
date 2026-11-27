const CSS_CLASSES = {
    root: 'toolbar-panels',
    panel: 'toolbar-panels__panel',
} as const;

/** What a toolbar does when its config does not say. */
const DEFAULT_ORIENTATION = 'vertical';

const WARNINGS = {
    widgetNotFound: (name: string) => `Toolbar widget '${name}' not found.`,
    panelNotFound: (id: string) =>
        `openPanel '${id}' is not the id of a panel item.`,
};

export { CSS_CLASSES, DEFAULT_ORIENTATION, WARNINGS };
