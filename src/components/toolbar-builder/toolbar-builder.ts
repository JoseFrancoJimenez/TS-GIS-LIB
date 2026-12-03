import * as BuilderConstants from './toolbar-builder.constants';
import { alignmentOf, placementOf } from './toolbar-builder.placement';
import type {
    BuiltToolbar,
    PanelItemConfig,
    ToolbarConfig,
    ToolbarWidgets,
} from './toolbar-builder.types';
import { ToggleButton } from '@/ui/buttons';
import { Toolbox } from '@/ui/toolbox';
import type { ToolChangeDetail } from '@/ui/toolbox';

/**
 * Presses the button of the open tool and releases the others. The toolbox
 * does not touch its buttons, so whoever made them follows its `toolchange`.
 * The button flips itself when it is clicked; this is what keeps it right when
 * the tool is closed or another one is opened some other way.
 *
 * @param toolbox - The toolbox whose `toolchange` is followed.
 * @param buttons - The buttons of its panel items, by the `id` of the item.
 */
const pressActiveButton = (
    toolbox: Toolbox,
    buttons: ReadonlyMap<string, ToggleButton>
): void => {
    toolbox.addEventListener('toolchange', (event) => {
        const { active } = (event as CustomEvent<ToolChangeDetail>).detail;
        for (const [id, button] of buttons) button.pressed = id === active;
    });
};

/**
 * Builds the toolbars of an application from a description: a toolbox with a
 * button for each item that shows a panel, and the panel itself. It is the one
 * that makes the buttons and gives each tool its title, icon and content, and
 * keeps the button of the open tool pressed; the toolbox connects them (a
 * button opens its tool in the one panel of the toolbar) and the widgets inside
 * do not know about any of it.
 *
 * It does not put the toolbox on the map: the page does, with the toolbox that
 * `build()` returns. The `corner` of the config is where the page will put it:
 * the side the panel opens on, and the edge of the toolbar it lines up with,
 * follow it and `orientation` so the panel opens over the map.
 *
 * ```typescript
 * const builder = new ToolbarBuilder({ layers, legend, home });
 * const { toolbox } = builder.build({
 *     corner: 'topRight',
 *     label: 'Map tools',
 *     openPanel: 'legend',
 *     items: [
 *         { id: 'home', type: 'widget', widget: 'home' },
 *         { id: 'layers', type: 'panel', widget: 'layers', title: 'Layers', icon: 'fa-solid fa-layer-group' },
 *         { id: 'legend', type: 'panel', widget: 'legend', title: 'Legend', icon: 'fa-solid fa-list' },
 *     ],
 * });
 * shell.addContent(toolbox, 'topRight');
 * ```
 *
 * The size a panel needs is the stylesheet's business, not the config's: give
 * the toolbar `classNames` and pick the tool with the toolbox's `active`
 * attribute (see `Toolbox`).
 *
 * To change what it makes, extend it and override `createToolbox()` (the
 * toolbox of a toolbar) or `createPanelButton()` (the button of a panel item).
 */
class ToolbarBuilder<W extends ToolbarWidgets> {
    readonly #widgets: W;

    /**
     * @param widgets - The elements the toolbars hold, by name
     */
    constructor(widgets: W) {
        this.#widgets = widgets;
    }

    /**
     * Builds a toolbar from its description. An item whose widget does not
     * exist is left out, with a warning. The toolbox is not in the page: add
     * it where the toolbar goes.
     *
     * @param config - The description of the toolbar.
     * @returns The toolbox of the toolbar.
     */
    build(config: ToolbarConfig<W>): BuiltToolbar {
        const toolbox = this.createToolbox(config);
        const panelButtons = this.#addItems(config, toolbox);
        // Before `active` is set: the toolbox announces it when it renders.
        pressActiveButton(toolbox, panelButtons);

        if (config.openPanel) {
            if (panelButtons.has(config.openPanel)) {
                toolbox.active = config.openPanel;
            } else {
                console.warn(
                    BuilderConstants.WARNINGS.panelNotFound(config.openPanel)
                );
            }
        }

        return { toolbox };
    }

    /**
     * Builds several toolbars, in the order of the record.
     *
     * @param configs - The description of each toolbar, by a name of the page's.
     * @returns The toolbar of each description, under the same name.
     */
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

    /**
     * The toolbox of a toolbar, with the orientation, the name, the classes and
     * the side of the panel the config gives. A subclass can override it to
     * make another one.
     *
     * @param config - The description of the toolbar.
     * @returns The toolbox, with no items yet.
     */
    protected createToolbox(config: ToolbarConfig<W>): Toolbox {
        const toolbox = new Toolbox();
        toolbox.classList.add(...(config.classNames ?? []));
        toolbox.orientation =
            config.orientation ?? BuilderConstants.DEFAULT_ORIENTATION;
        if (config.label) toolbox.label = config.label;
        toolbox.placement = placementOf(config);
        toolbox.alignment = alignmentOf(config);
        return toolbox;
    }

    /**
     * The button of a panel item: a toggle, pressed while its panel is open. A
     * subclass can override it to make another one.
     *
     * @param item - The panel item the button is for.
     * @returns The button, with the title and the icon of the item.
     */
    protected createPanelButton(item: PanelItemConfig<W>): ToggleButton {
        return new ToggleButton().configure({
            title: item.title,
            icon: item.icon,
        });
    }

    /**
     * Puts the items in the toolbox: a widget goes in as its button, a panel
     * item gets a button and shows its widget in the panel. Returns the buttons
     * of the panel items, by `id`.
     *
     * @param config - The description of the toolbar.
     * @param toolbox - The toolbox the items go in.
     * @returns The buttons of the panel items, by the `id` of the item.
     */
    #addItems(
        config: ToolbarConfig<W>,
        toolbox: Toolbox
    ): Map<string, ToggleButton> {
        const panelButtons = new Map<string, ToggleButton>();

        for (const item of config.items) {
            const widget = this.#widgets[item.widget];
            if (!widget) {
                console.warn(
                    BuilderConstants.WARNINGS.widgetNotFound(item.widget)
                );
                continue;
            }

            if (item.type === 'widget') {
                toolbox.addTool({ id: item.id, button: widget });
                continue;
            }

            const button = this.createPanelButton(item);
            toolbox.addTool({
                id: item.id,
                title: item.title,
                button,
                content: widget,
            });
            panelButtons.set(item.id, button);
        }

        return panelButtons;
    }
}

export { ToolbarBuilder };
