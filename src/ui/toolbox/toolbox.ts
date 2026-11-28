import './toolbox.css';
import * as ToolboxConstants from './toolbox.constants';
import {
    TOOLBOX_ALIGNMENTS,
    TOOLBOX_PLACEMENTS,
    type ToolChangeDetail,
    type ToolboxAlignment,
    type ToolboxElements,
    type ToolboxPlacement,
    type ToolboxTool,
} from './toolbox.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { ToggleButton } from '@/ui/buttons';
import { Panel } from '@/ui/panel';
import { Toolbar, TOOLBAR_ORIENTATIONS } from '@/ui/toolbar';
import type { ToolbarOrientation } from '@/ui/toolbar';

const css = ToolboxConstants.CSS_CLASSES;

/** What the toolbox keeps of each tool. */
interface ToolEntry {
    tool: ToolboxTool;
    button: ToggleButton;
    /** Holds the tool's content in the panel; hidden unless it is active. */
    wrapper: HTMLElement;
}

/**
 * Toolbox component: a toolbar of tools and the panel where the active tool
 * shows its content. A click on a tool's button shows its content in the
 * panel; a click on the active one, or the panel's close button or Escape,
 * closes it. There is one panel: it opens beside the toolbar and shows one
 * tool at a time.
 *
 * It holds a `Toolbar` and a `Panel`, which know nothing about each other:
 * the toolbox is what connects them. It does not position itself, so add it to
 * a corner of the map shell or place it with CSS.
 *
 * ```typescript
 * const toolbox = new Toolbox();
 * toolbox.label = 'Map tools';
 * toolbox.addTool({
 *     id: 'layers',
 *     title: 'Layers',
 *     icon: 'fa-solid fa-layer-group',
 *     content: tableOfContents,
 * });
 * toolbox.addTool({
 *     id: 'table',
 *     title: 'Table',
 *     icon: 'fa-solid fa-table',
 *     content: table,
 *     width: '32rem',
 *     maxHeight: '20rem',
 * });
 * shell.addContent(toolbox, 'topLeft');
 * ```
 *
 * - `active` attribute: the `id` of the open tool. Without it, or with an `id`
 *   no tool has (yet), the panel is closed.
 * - `orientation` attribute: of the toolbar, `vertical` (default) or
 *   `horizontal`. `label` attribute: the accessible name of the toolbar.
 * - `placement` attribute: the side of the toolbar the panel opens on,
 *   `right` (default), `left`, `below` or `above`. `alignment` attribute: the
 *   edge of the toolbar the panel lines up with, `start` or `end`: top or
 *   bottom for a panel beside the toolbar (`end` is for a toolbox in a bottom
 *   corner, so the panel grows upwards), left or right for one below or above
 *   it. (Not `align`: that is an old HTML attribute the browser turns into
 *   `text-align`.)
 * - The panel is drawn beside the toolbar and never grows past the positioned
 *   element the toolbox is in (a corner of the map shell, a `position:
 *   relative` card...): its size is `stretch`, the room it has from where it
 *   is to the edge of that element, and it scrolls its content when it needs
 *   to. Put the toolbox inside such an element; without one the limit is the
 *   page, and a toolbox far down a long page gets no room, so set
 *   `--toolbox-panel-max-width` and `--toolbox-panel-max-height` to `none`.
 *   Browsers without `stretch` (Firefox) set no limit.
 * - A tool can ask for its own `width` and `maxHeight` (a taller content
 *   scrolls) while it is active; without them the panel uses the default
 *   width and the content is as tall as it is, up to the room the panel has.
 * - The content of every tool stays in the page while it is closed, so a
 *   widget keeps its state.
 * - Every change of tool dispatches a bubbling `toolchange` event with
 *   `{ active }` as detail. The `openchange` of the panel and the `change` of
 *   the buttons stay inside the toolbox.
 * - Closing the panel from inside returns the focus to the tool's button.
 *
 * CSS variables on the host: `--toolbox-panel-width` and `--toolbox-gap`; the
 * toolbar and panel variables work too.
 */
class Toolbox extends WebComponent<ToolboxElements> {
    static readonly tagName: string = ToolboxConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...ToolboxConstants.OBSERVED_ATTRIBUTES];
    }

    #tools = new Map<string, ToolEntry>();
    /** The tool the panel shows, as last announced. */
    #shown: string | null = null;
    /** Classes the active tool put on the panel. */
    #toolClassNames: string[] = [];
    /** True while the toolbox itself opens or closes the panel. */
    #syncing = false;

    /** The `id` of the open tool, or `null` when the panel is closed. */
    get active(): string | null {
        return this.getAttribute('active') || null;
    }

    set active(value: string | null) {
        if (value) this.setAttribute('active', value);
        else this.removeAttribute('active');
    }

    get orientation(): ToolbarOrientation {
        const value = this.getAttribute('orientation');
        return (
            TOOLBAR_ORIENTATIONS.find((option) => option === value) ??
            TOOLBAR_ORIENTATIONS[0]
        );
    }

    set orientation(value: ToolbarOrientation) {
        this.setAttribute('orientation', value);
    }

    /** Accessible name of the toolbar. */
    get label(): string {
        return this.getAttribute('label') ?? '';
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    get placement(): ToolboxPlacement {
        const value = this.getAttribute('placement');
        return (
            TOOLBOX_PLACEMENTS.find((option) => option === value) ??
            TOOLBOX_PLACEMENTS[0]
        );
    }

    set placement(value: ToolboxPlacement) {
        this.setAttribute('placement', value);
    }

    get alignment(): ToolboxAlignment {
        const value = this.getAttribute('alignment');
        return (
            TOOLBOX_ALIGNMENTS.find((option) => option === value) ??
            TOOLBOX_ALIGNMENTS[0]
        );
    }

    set alignment(value: ToolboxAlignment) {
        this.setAttribute('alignment', value);
    }

    /**
     * Adds a tool: a button at the end of the toolbar, and its content to the
     * panel. A tool with the `id` of another one replaces it. Before the
     * toolbox has rendered, it is added on render.
     */
    addTool(tool: ToolboxTool): void {
        this.whenRendered(() => {
            this.#removeTool(tool.id);

            const button = new ToggleButton();
            button.title = tool.title;
            button.icon = tool.icon;
            button.dataset.tool = tool.id;

            const wrapper = document.createElement('div');
            wrapper.className = css.tool;
            wrapper.hidden = true;
            wrapper.append(tool.content);

            this.elems.toolbar.addContent(button);
            this.elems.panel.addContent(wrapper);
            this.#tools.set(tool.id, { tool, button, wrapper });
            this.#sync();
        });
    }

    /** Removes a tool. If it was the open one, the panel closes. */
    removeTool(id: string): void {
        this.whenRendered(() => {
            this.#removeTool(id);
            if (this.active === id) this.active = null;
            this.#sync();
        });
    }

    afterRender(): void {
        const { toolbar, panel } = this.elems;

        // The toolbox is what consumers know: its event replaces these.
        toolbar.addEventListener('change', this.#onToolButtonChange);
        panel.addEventListener('openchange', this.#onPanelOpenChange);

        this.#syncToolbar();
        this.#sync();
    }

    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;

        if (name === 'active') this.#sync();
        else this.#syncToolbar();
    }

    /**
     * The panel sits in an anchor with no size, next to the toolbar. The
     * anchor is only there to give the panel its place: the panel is `position:
     * absolute` with no `top`, `left`, `right` or `bottom`, so it stays where
     * the flow would put it (beside the toolbar), while what limits its size
     * is the positioned element the toolbox is in, such as a corner of the map.
     */
    html(): string {
        return `
            <${Toolbar.tagName} class="${css.toolbar}" data-elem="toolbar"></${Toolbar.tagName}>
            <span class="${css.panelAnchor}">
                <${Panel.tagName} class="${css.panel}" data-elem="panel"></${Panel.tagName}>
            </span>
        `;
    }

    /** A tool button was pressed: its tool opens, or closes if it was open. */
    #onToolButtonChange = (event: Event): void => {
        const button = event.target;
        if (!(button instanceof ToggleButton) || !button.dataset.tool) return;

        event.stopPropagation();
        this.active = button.pressed ? button.dataset.tool : null;
    };

    /** The user closed the panel (its button, Escape): no tool is active. */
    #onPanelOpenChange = (event: Event): void => {
        event.stopPropagation();
        if (this.#syncing) return;

        const { open } = (event as CustomEvent<{ open: boolean }>).detail;
        if (open || !this.active) return;

        // Closing hides the focused control: give the focus back to the button.
        const entry = this.#tools.get(this.active);
        const focusWasInside = this.elems.panel.contains(
            document.activeElement
        );
        this.active = null;
        if (focusWasInside) entry?.button.elems.control.focus();
    };

    /** Passes the toolbar its orientation and name. */
    #syncToolbar(): void {
        const { toolbar } = this.elems;
        toolbar.orientation = this.orientation;
        toolbar.label = this.label;
    }

    /**
     * Shows the active tool: its button is pressed, its content visible, and
     * the panel open with its title, width and classes. Announces a change.
     */
    #sync(): void {
        const { panel } = this.elems;
        const active =
            this.active !== null && this.#tools.has(this.active)
                ? this.active
                : null;
        const current = active ? this.#tools.get(active) : undefined;

        for (const [id, { button, wrapper }] of this.#tools) {
            button.pressed = id === active;
            wrapper.hidden = id !== active;
        }

        panel.classList.remove(...this.#toolClassNames);
        this.#toolClassNames = current?.tool.classNames ?? [];
        panel.classList.add(...this.#toolClassNames);

        this.#setPanelSize('--panel-width', current?.tool.width);
        this.#setPanelSize(
            '--panel-content-max-height',
            current?.tool.maxHeight
        );
        if (current) panel.label = current.tool.title;
        this.#syncing = true;
        panel.open = current !== undefined;
        this.#syncing = false;

        if (active !== this.#shown) {
            this.#shown = active;
            this.dispatchEvent(
                new CustomEvent<ToolChangeDetail>(
                    ToolboxConstants.TOOL_CHANGE_EVENT,
                    { detail: { active }, bubbles: true }
                )
            );
        }
    }

    /** Sets a size variable of the panel, or removes it when there is none. */
    #setPanelSize(property: string, value: string | undefined): void {
        const { style } = this.elems.panel;
        if (value) style.setProperty(property, value);
        else style.removeProperty(property);
    }

    #removeTool(id: string): void {
        const entry = this.#tools.get(id);
        if (!entry) return;

        entry.button.remove();
        entry.wrapper.remove();
        this.#tools.delete(id);
    }
}

/** Registers the toolbox as a custom element. */
customElements.define(Toolbox.tagName, Toolbox);

export { Toolbox };
