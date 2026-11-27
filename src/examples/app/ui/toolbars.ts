import type { ToolbarConfig } from '@/components/toolbar-builder';

/** The elements the toolbars hold, by the names the config uses. */
interface ExampleWidgets extends Record<string, HTMLElement> {
    home: HTMLElement;
    ottawa: HTMLElement;
    vancouver: HTMLElement;
    help: HTMLElement;
    clicks: HTMLElement;
}

/**
 * The toolbars of the application, as data: what each one holds and where it
 * goes. Both are on the right because the default OpenLayers zoom control sits
 * in the top-left corner.
 */
const createToolbarConfigs = () =>
    ({
        mapTools: {
            position: 'topRight',
            label: 'Map tools',
            items: [
                { id: 'home', type: 'widget', widget: 'home' },
                { id: 'ottawa', type: 'widget', widget: 'ottawa' },
                { id: 'vancouver', type: 'widget', widget: 'vancouver' },
            ],
        },
        panels: {
            position: 'topRight',
            label: 'Panels',
            items: [
                {
                    id: 'help',
                    type: 'panel',
                    widget: 'help',
                    title: 'Help',
                    icon: 'fa-solid fa-circle-info',
                },
                {
                    id: 'clicks',
                    type: 'panel',
                    widget: 'clicks',
                    title: 'Clicks',
                    icon: 'fa-solid fa-clock-rotate-left',
                },
            ],
        },
    }) satisfies Record<string, ToolbarConfig<ExampleWidgets>>;

export { createToolbarConfigs };
export type { ExampleWidgets };
