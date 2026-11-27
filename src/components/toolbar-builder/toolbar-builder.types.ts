import type { MapPosition } from '@/ui/mapShell';
import type { Panel } from '@/ui/panel';
import type { Toolbar, ToolbarOrientation } from '@/ui/toolbar';

/** The elements a toolbar can hold, by name. Each one is used once. */
type ToolbarWidgets = Record<string, HTMLElement>;

/** The side of the toolbar the panels open on. */
const PANEL_PLACEMENTS = ['left', 'right', 'above', 'below'] as const;

type PanelPlacement = (typeof PANEL_PLACEMENTS)[number];

/** The edge of the toolbar a panel above or below it lines up with. */
type PanelAlign = 'start' | 'end';

/** An item whose element goes into the toolbar as it is (a button). */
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
    /** Extra classes for this panel. */
    panelClassNames?: string[];
}

/** An item of the toolbar. `id` names it for `getPanel()` and `openPanel`. */
type ToolbarItemConfig<W extends ToolbarWidgets> =
    WidgetItemConfig<W> | PanelItemConfig<W>;

interface ToolbarConfig<W extends ToolbarWidgets> {
    /** Corner of the map shell to add the toolbar to. Without it, add `element` yourself. */
    position?: MapPosition;
    /** `vertical` by default. */
    orientation?: ToolbarOrientation;
    /** Accessible name of the toolbar. */
    label?: string;
    /** Extra classes for `element`, the box with the toolbar and its panels. */
    classNames?: string[];
    /** Side the panels open on. By default it follows `position`. */
    panelPlacement?: PanelPlacement;
    /** Extra classes for every panel of the toolbar. */
    panelClassNames?: string[];
    /** `id` of the panel that starts open. */
    openPanel?: string;
    items: ToolbarItemConfig<W>[];
}

/** What `build()` makes. */
interface BuiltToolbar {
    /** The box with the toolbar and its panels: this is what goes on the map. */
    element: HTMLElement;
    toolbar: Toolbar;
    /** The panels, by the `id` of their item. */
    panels: ReadonlyMap<string, Panel>;
}

export { PANEL_PLACEMENTS };
export type {
    ToolbarWidgets,
    PanelPlacement,
    PanelAlign,
    WidgetItemConfig,
    PanelItemConfig,
    ToolbarItemConfig,
    ToolbarConfig,
    BuiltToolbar,
};
