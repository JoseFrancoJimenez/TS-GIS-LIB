import './toolbar-builder.css';
import * as BuilderConstants from './toolbar-builder.constants';
import { alignOf, placementOf } from './toolbar-builder.placement';
import type {
    BuiltToolbar,
    PanelItemConfig,
    ToolbarConfig,
    ToolbarWidgets,
} from './toolbar-builder.types';
import { Button } from '@/ui/buttons';
import type { MapUIShell } from '@/ui/mapShell';
import { Panel } from '@/ui/panel';
import { Toolbar } from '@/ui/toolbar';

const css = BuilderConstants.CSS_CLASSES;

/** The toolbar itself, with the orientation and the name the config gives. */
const createToolbar = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>
): Toolbar => {
    const toolbar = new Toolbar();
    toolbar.orientation =
        config.orientation ?? BuilderConstants.DEFAULT_ORIENTATION;
    if (config.label) toolbar.label = config.label;
    return toolbar;
};

/**
 * The box that holds the toolbar and its panels. It is the positioned element
 * the panels are placed against, and the side they open on is data on it, for
 * the stylesheet.
 */
const createBox = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>,
    toolbar: Toolbar
): HTMLElement => {
    const box = document.createElement('div');
    box.classList.add(css.root, ...(config.classNames ?? []));
    box.dataset.panelPlacement = placementOf(config);
    box.dataset.panelAlign = alignOf(config);
    box.append(toolbar);
    return box;
};

/** A panel with the widget, and the toolbar button that toggles it. */
const createPanelItem = <W extends ToolbarWidgets>(
    item: PanelItemConfig<W>,
    widget: HTMLElement,
    panelClassNames: string[] = []
): { button: Button; panel: Panel } => {
    const panel = new Panel();
    panel.label = item.title;
    panel.content = widget;
    panel.classList.add(
        css.panel,
        ...panelClassNames,
        ...(item.panelClassNames ?? [])
    );

    const button = new Button();
    button.title = item.title;
    button.icon = item.icon;
    button.addEventListener('click', () => panel.toggle());

    return { button, panel };
};

/** Opens the panel of the item with that `id`, warning when there is none. */
const openPanel = (id: string, panels: Map<string, Panel>): void => {
    const panel = panels.get(id);
    if (panel) panel.open = true;
    else console.warn(BuilderConstants.WARNINGS.panelNotFound(id));
};

/**
 * Opening one panel of the toolbar closes the others. It listens to the
 * panels' `openchange` on the box, so the panels do not know about each
 * other. Panels nested inside a widget are not touched.
 */
const closeTheOthers = (box: HTMLElement, panels: Panel[]): void => {
    box.addEventListener('openchange', (event) => {
        const opened = event.target;
        if (!(opened instanceof Panel) || !opened.open) return;
        if (!panels.includes(opened)) return;

        for (const panel of panels) {
            if (panel !== opened) panel.open = false;
        }
    });
};

/**
 * Builds the toolbars of an application from a description: a toolbar, a
 * button for each item that shows a panel, and the panel itself. It is the one
 * that knows how they relate (a button toggles its panel, the panels of a
 * toolbar are never open together); the toolbar, the buttons, the panels and
 * the widgets inside them do not know each other.
 *
 * Each toolbar is made of a box that holds the toolbar and its panels, which
 * open beside it. `element` is that box, and it is added to a corner of the
 * map shell when the config has a `position`.
 *
 * ```typescript
 * const builder = new ToolbarBuilder(map.shell, { layers, legend, home });
 * builder.build({
 *     position: 'topRight',
 *     label: 'Map tools',
 *     openPanel: 'legend',
 *     items: [
 *         { id: 'home', type: 'widget', widget: 'home' },
 *         { id: 'layers', type: 'panel', widget: 'layers', title: 'Layers', icon: 'fa-solid fa-layer-group' },
 *         { id: 'legend', type: 'panel', widget: 'legend', title: 'Legend', icon: 'fa-solid fa-list' },
 *     ],
 * });
 * ```
 */
class ToolbarBuilder<W extends ToolbarWidgets> {
    readonly #shell: MapUIShell;
    readonly #widgets: W;
    readonly #panels = new Map<string, Panel>();

    /**
     * @param shell - The shell the toolbars with a `position` are added to
     * @param widgets - The elements the toolbars hold, by name
     */
    constructor(shell: MapUIShell, widgets: W) {
        this.#shell = shell;
        this.#widgets = widgets;
    }

    /**
     * Builds a toolbar from its description. An item whose widget does not
     * exist is left out, with a warning.
     */
    build(config: ToolbarConfig<W>): BuiltToolbar {
        const toolbar = createToolbar(config);
        const element = createBox(config, toolbar);
        const panels = this.#addItems(config, toolbar, element);

        if (config.openPanel) openPanel(config.openPanel, panels);
        closeTheOthers(element, [...panels.values()]);
        if (config.position) this.#shell.addContent(element, config.position);

        return { element, toolbar, panels };
    }

    /** Builds several toolbars, in the order of the record. */
    buildMany(
        configs: Record<string, ToolbarConfig<W>>
    ): Record<string, BuiltToolbar> {
        return Object.fromEntries(
            Object.entries(configs).map(([key, config]) => [
                key,
                this.build(config),
            ])
        );
    }

    /** The panel of the item with that `id`, from any toolbar built so far. */
    getPanel(id: string): Panel | undefined {
        return this.#panels.get(id);
    }

    /**
     * Puts the items in the toolbar: a widget goes in as it is, a panel item
     * adds its button to the toolbar and its panel to the box. Returns the
     * panels by the `id` of their item.
     */
    #addItems(
        config: ToolbarConfig<W>,
        toolbar: Toolbar,
        box: HTMLElement
    ): Map<string, Panel> {
        const panels = new Map<string, Panel>();

        for (const item of config.items) {
            const widget = this.#widgets[item.widget];
            if (!widget) {
                console.warn(
                    BuilderConstants.WARNINGS.widgetNotFound(item.widget)
                );
                continue;
            }

            if (item.type === 'widget') {
                toolbar.addContent(widget);
                continue;
            }

            const { button, panel } = createPanelItem(
                item,
                widget,
                config.panelClassNames
            );
            toolbar.addContent(button);
            box.append(panel);
            panels.set(item.id, panel);
            this.#panels.set(item.id, panel);
        }

        return panels;
    }
}

export { ToolbarBuilder };
