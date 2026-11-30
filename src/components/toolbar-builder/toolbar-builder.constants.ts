/** What a toolbar does when its config does not say. */
const DEFAULT_ORIENTATION = 'vertical';

const WARNINGS = {
    widgetNotFound: (name: string): string =>
        `Toolbar widget '${name}' not found.`,
    panelNotFound: (id: string): string =>
        `openPanel '${id}' is not the id of a panel item.`,
} as const;

export { DEFAULT_ORIENTATION, WARNINGS };
