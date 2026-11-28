/** What a toolbar does when its config does not say. */
const DEFAULT_ORIENTATION = 'vertical';

const WARNINGS = {
    widgetNotFound: (name: string) => `Toolbar widget '${name}' not found.`,
    panelNotFound: (id: string) =>
        `openPanel '${id}' is not the id of a panel item.`,
};

export { DEFAULT_ORIENTATION, WARNINGS };
