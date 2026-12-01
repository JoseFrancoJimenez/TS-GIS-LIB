import type { MapPosition } from '@/ui/mapShell';
import type { ToolbarOrientation } from '@/ui/toolbar';
import type { Toolbox, ToolboxPlacement } from '@/ui/toolbox';

/** The elements a toolbar can hold, by name. Each one is used once. */
type ToolbarWidgets = Record<string, HTMLElement>;

/**
 * An item whose element goes into the toolbar as it is, such as a button that
 * does something. It opens no panel: whoever made the element listens to it.
 */
interface WidgetItemConfig<W extends ToolbarWidgets> {
    id: string;
    type: 'widget';
    widget: keyof W & string;
}

/** An item that gets a button in the toolbar, which opens a panel with its element. */
interface PanelItemConfig<W extends ToolbarWidgets> {
    id: string;
    type: 'panel';
    widget: keyof W & string;
    /** Accessible name of the button, and header of the panel. */
    title: string;
    /** Icon classes of the button. */
    icon: string;
}

/** An item of the toolbar. `id` names it for `openPanel`. */
type ToolbarItemConfig<W extends ToolbarWidgets> =
    WidgetItemConfig<W> | PanelItemConfig<W>;

interface ToolbarConfig<W extends ToolbarWidgets> {
    /**
     * The corner of the map shell the page will put the toolbar in: the panel
     * opens away from it. The builder does not add the toolbar to the map.
     */
    corner?: MapPosition;
    /** `vertical` by default. */
    orientation?: ToolbarOrientation;
    /** Accessible name of the toolbar. */
    label?: string;
    /**
     * Classes for the toolbox. They are what the stylesheet of the app picks a
     * toolbar by, such as to give a panel its size (see `Toolbox`).
     */
    classNames?: string[];
    /** Side the panel opens on. By default it follows `corner`. */
    panelPlacement?: ToolboxPlacement;
    /** `id` of the panel item that starts open. */
    openPanel?: string;
    items: ToolbarItemConfig<W>[];
}

/** What `build()` makes. */
interface BuiltToolbar {
    /** The toolbar with its panel: this is what goes on the map. */
    toolbox: Toolbox;
}

export type {
    ToolbarWidgets,
    WidgetItemConfig,
    PanelItemConfig,
    ToolbarItemConfig,
    ToolbarConfig,
    BuiltToolbar,
};
