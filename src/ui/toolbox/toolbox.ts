import './toolbox.css';
import * as ToolboxConstants from './toolbox.constants';
import {
    TOOLBOX_ALIGNMENTS,
    TOOLBOX_PLACEMENTS,
    type ToolChangeDetail,
    type ToolClickDetail,
    type ToolboxAlignment,
    type ToolboxElements,
    type ToolboxPlacement,
    type ToolboxTool,
} from './toolbox.types';
import type { ToolEntry } from './toolbox.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Panel } from '@/ui/panel';
import { Toolbar, TOOLBAR_ORIENTATIONS } from '@/ui/toolbar';
import type { ToolbarOrientation } from '@/ui/toolbar';

const css = ToolboxConstants.CSS_CLASSES;

/**
 * A toolbar of tools and the panel where the active tool shows its content.
 * Clicking a tool's button opens its content; clicking the active one, the
 * panel's close button or Escape closes it. It does not position itself.
 *
 * The caller builds the buttons and the contents. A tool with `content` opens
 * the panel; one without it is an action: listen to its button, or to
 * `toolclick`. The toolbox only listens to the `click` of the buttons.
 *
 * ```typescript
 * const layers = new ToggleButton();
 * layers.icon = 'fa-solid fa-layer-group';
 * layers.title = 'Layers';
 *
 * const home = new Button();
 * home.icon = 'fa-solid fa-house';
 * home.title = 'Home';
 * home.addEventListener('click', () => map.goHome());
 *
 * const toolbox = new Toolbox();
 * toolbox.label = 'Map tools';
 * toolbox.addTool({
 *     id: 'layers',
 *     title: 'Layers',
 *     button: layers,
 *     content: tableOfContents,
 * });
 * toolbox.addTool({ id: 'home', button: home });
 * shell.addContent(toolbox, 'topLeft');
 * ```
 *
 * - `active` attribute: the `id` of the open tool; without one the panel is
 *   closed.
 * - `orientation` (`vertical` or `horizontal`) and `label` of the toolbar.
 * - `placement` (`right`, `left`, `below` or `above`) and `alignment` (`start`
 *   or `end`) of the panel.
 * - The panel never grows past the positioned element the toolbox is in;
 *   without one, set `--toolbox-panel-max-width` and
 *   `--toolbox-panel-max-height` to `none`.
 * - A tool that needs another size says so in CSS:
 *   `.app-toolbox[active='table'] { --toolbox-panel-width: 32rem; }`.
 * - The contents stay in the page while closed, so widgets keep their state.
 * - `toolchange` event (bubbles): `{ active }`. `toolclick` event (bubbles):
 *   `{ id }`, for any tool, after `toolchange`.
 *
 * CSS variables on the host: `--toolbox-panel-width`, `--toolbox-gap`, and
 * those of the toolbar and the panel.
 */
class Toolbox extends WebComponent<ToolboxElements> {
    static readonly tagName: string = ToolboxConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the toolbox follows: `active`, `orientation`, `label`, `placement` and `alignment`. */
    static get observedAttributes(): string[] {
        return [...ToolboxConstants.OBSERVED_ATTRIBUTES];
    }

    /** The tools added, by `id`. */
    #tools = new Map<string, ToolEntry>();

    /** The tool the panel shows, as last announced. */
    #shown: string | null = null;
    /** True while the toolbox itself opens or closes the panel. */
    #syncing = false;

    /** The `id` of the open tool, or `null` when the panel is closed. */
    get active(): string | null {
        return this.getAttribute('active') || null;
    }

    /** @param value - The `id` of the tool to open, or `null` to close the panel. */
    set active(value: string | null) {
        if (value) this.setAttribute('active', value);
        else this.removeAttribute('active');
    }

    /** The direction of the toolbar: `vertical` (default) or `horizontal`. */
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

    /** The side of the toolbar the panel opens on: `right` (default), `left`, `below` or `above`. */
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

    /** The edge of the toolbar the panel lines up with: `start` (default) or `end`. */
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
     * Adds a tool: its button to the toolbar and, if it has `content`, the
     * content to the panel. The same `id` replaces it. It waits for the
     * toolbox to be rendered.
     *
     * @param tool - The tool.
     */
    addTool(tool: ToolboxTool): void {
        this.whenRendered(() => {
            this.#removeTool(tool.id);
            this.elems.toolbar.addContent(tool.button);

            let wrapper: HTMLElement | null = null;
            if (tool.content) {
                wrapper = document.createElement('div');
                wrapper.className = css.tool;
                wrapper.hidden = true;
                wrapper.append(tool.content);
                this.elems.panel.addContent(wrapper);
            }

            this.#tools.set(tool.id, {
                title: tool.title,
                button: tool.button,
                wrapper,
            });
            this.#sync();
        });
    }

    /**
     * Removes a tool, its button and its content. If it is the open one, the
     * panel closes.
     *
     * @param id - The `id` of the tool.
     */
    removeTool(id: string): void {
        this.whenRendered(() => {
            this.#removeTool(id);
            if (this.active === id) this.active = null;
            this.#sync();
        });
    }

    /**
     * Changes the panel's header of a tool (not the `title` of its button).
     *
     * @param id - The `id` of the tool. An unknown one is ignored.
     * @param title - The new header, or `undefined` for none.
     */
    setToolTitle(id: string, title: string | undefined): void {
        this.whenRendered(() => {
            const entry = this.#tools.get(id);
            if (!entry) return;

            entry.title = title;
            if (this.#shown === id) this.elems.panel.label = title ?? '';
        });
    }

    /** Connects the toolbar and the panel, and shows the active tool. */
    afterRender(): void {
        const { toolbar, panel } = this.elems;

        // The toolbox is what consumers know: its event replaces the panel's.
        toolbar.addEventListener('click', this.#onToolbarClick);
        panel.addEventListener('openchange', this.#onPanelOpenChange);

        this.#syncToolbar();
        this.#sync();
    }

    /**
     * `active` changes the tool shown; the rest goes to the toolbar. It does
     * nothing before the toolbox is rendered.
     *
     * @param name - The attribute that changed.
     * @param oldValue - What it was, or `null` if it was not there.
     * @param newValue - What it is, or `null` if it was taken off.
     */
    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;

        if (name === 'active') this.#sync();
        else this.#syncToolbar();
    }

    /** @returns The markup: the toolbar, and the panel in a box that anchors it. */
    html(): string {
        return `
            <${Toolbar.tagName} class="${css.toolbar}" data-elem="toolbar"></${Toolbar.tagName}>
            <span class="${css.panelAnchor}">
                <${Panel.tagName} class="${css.panel}" data-elem="panel"></${Panel.tagName}>
            </span>
        `;
    }

    /**
     * Opens or closes the tool of the clicked button, and announces the click
     * with `toolclick`.
     *
     * @param event - The click, anywhere in the toolbar.
     */
    #onToolbarClick = (event: Event): void => {
        const id = this.#idOf(event.target as Node);
        if (id === null) return;

        if (this.#tools.get(id)?.wrapper) {
            this.active = this.active === id ? null : id;
        }
        this.dispatchEvent(
            new CustomEvent<ToolClickDetail>(
                ToolboxConstants.TOOL_CLICK_EVENT,
                { detail: { id }, bubbles: true }
            )
        );
    };

    /**
     * The user closed the panel (its button, Escape): no tool is active.
     *
     * @param event - The `openchange` of the panel.
     */
    #onPanelOpenChange = (event: Event): void => {
        event.stopPropagation();
        if (this.#syncing) return;

        const { open } = (event as CustomEvent<{ open: boolean }>).detail;
        if (open || !this.active) return;

        // Closing hides the focused control: the button gets the focus back.
        const entry = this.#tools.get(this.active);
        const focusWasInside = this.elems.panel.contains(
            document.activeElement
        );
        this.active = null;
        if (focusWasInside) entry?.button.focus();
    };

    /** Passes the toolbar its orientation and name. */
    #syncToolbar(): void {
        const { toolbar } = this.elems;
        toolbar.orientation = this.orientation;
        toolbar.label = this.label;
    }

    /** Shows the active tool in the panel, and announces a change. */
    #sync(): void {
        const { panel } = this.elems;
        const entry = this.active ? this.#tools.get(this.active) : undefined;
        const current = entry?.wrapper ? entry : undefined;
        const active = current ? this.active : null;

        for (const [id, { wrapper }] of this.#tools) {
            if (wrapper) wrapper.hidden = id !== active;
        }

        if (current) panel.label = current.title ?? '';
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

    /**
     * The tool whose button is, or holds, a node.
     *
     * @param node - The node, such as the target of a click.
     * @returns The `id` of the tool, or `null` if there is none.
     */
    #idOf(node: Node): string | null {
        for (const [id, entry] of this.#tools) {
            if (entry.button.contains(node)) return id;
        }
        return null;
    }

    /**
     * Takes a tool out, with its button and its content. It announces nothing.
     *
     * @param id - The `id` of the tool. An unknown one is ignored.
     */
    #removeTool(id: string): void {
        const entry = this.#tools.get(id);
        if (!entry) return;

        entry.button.remove();
        entry.wrapper?.remove();
        this.#tools.delete(id);
    }
}

/** Registers the toolbox as a custom element. */
customElements.define(Toolbox.tagName, Toolbox);

export { Toolbox };
