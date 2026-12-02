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
 * A toolbar of tools and the panel where the active tool shows its content. A
 * click on a tool's button opens its content in the panel; a click on the
 * active one, the panel's close button or Escape closes it. There is one panel,
 * and it shows one tool at a time.
 *
 * It connects a `Toolbar` and a `Panel`, which know nothing of each other. It
 * does not position itself: add it to a corner of the map shell or use CSS.
 *
 * The caller builds the buttons and the contents. A tool with `content` opens
 * the panel; one without it is an action, and whoever builds it listens to its
 * button or to the `toolclick` of the toolbox. Any button works: the toolbox
 * listens to its `click` and sets nothing on it. Showing that a tool is open
 * (pressed, expanded) is up to whoever made the button, who can follow
 * `active` or `toolchange`.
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
 * - `active` attribute: the `id` of the open tool. With none, or an `id` with no
 *   content, the panel is closed. The panel's header is the tool's `title`
 *   (`setToolTitle()` changes it).
 * - `orientation` attribute: of the toolbar, `vertical` (default) or
 *   `horizontal`. `label` attribute: the toolbar's accessible name.
 * - `placement` attribute: the side the panel opens on: `right` (default),
 *   `left`, `below` or `above`. `alignment` attribute: the edge of the toolbar
 *   it lines up with, `start` or `end` (`end` is for a toolbox in a bottom
 *   corner, so the panel grows upwards). Not `align`: the browser turns that
 *   old attribute into `text-align`.
 * - The panel never grows past the positioned element the toolbox is in (a
 *   corner of the map shell, a `position: relative` card...): its size is
 *   `stretch`, the room up to that edge, and it scrolls its content if needed.
 *   Without such an element the limit is the page: set
 *   `--toolbox-panel-max-width` and `--toolbox-panel-max-height` to `none`.
 *   Browsers without `stretch` (Firefox) set no limit.
 * - A tool that needs another panel size says so in CSS, with `active` as the
 *   selector: `.app-toolbox[active='table'] { --toolbox-panel-width: 32rem;
 *   --panel-content-max-height: 20rem; }`.
 * - The content of every tool stays in the page while closed, so widgets keep
 *   their state.
 * - `toolchange` event (bubbles): `{ active }`, on every change of tool. The
 *   `openchange` of the panel stays inside.
 * - `toolclick` event (bubbles): `{ id }`, on a click on the button of any
 *   tool, actions too, after the tool opened or closed (`toolchange` comes
 *   first).
 * - Closing the panel from inside returns the focus to the tool's button.
 *
 * CSS variables on the host: `--toolbox-panel-width` and `--toolbox-gap`; the
 * toolbar and panel variables work too, such as `--panel-content-max-height`.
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
     * content to the panel. A tool with the `id` of another one replaces it.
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

    /** Removes a tool, its button (taken out of the page, not destroyed) and its content. If it was open, the panel closes. */
    removeTool(id: string): void {
        this.whenRendered(() => {
            this.#removeTool(id);
            if (this.active === id) this.active = null;
            this.#sync();
        });
    }

    /**
     * Changes the title of a tool: the panel's header while it is active. It is
     * not the `title` of its button: whoever changes one changes the other.
     * Does nothing for an unknown `id`.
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

    /** `active` changes the tool that is shown; the other attributes go to the toolbar. */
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
     * The panel sits in an anchor with no size, beside the toolbar: it is
     * `position: absolute` with no offsets, so it stays where the flow puts it,
     * and the positioned element the toolbox is in limits its size.
     */
    html(): string {
        return `
            <${Toolbar.tagName} class="${css.toolbar}" data-elem="toolbar"></${Toolbar.tagName}>
            <span class="${css.panelAnchor}">
                <${Panel.tagName} class="${css.panel}" data-elem="panel"></${Panel.tagName}>
            </span>
        `;
    }

    /**
     * A button of the toolbar was clicked: a tool with content opens, or closes
     * if it was open. The click is announced too (actions included) and goes on
     * to whoever listens to the button.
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

    /** The user closed the panel (its button, Escape): no tool is active. */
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

    /**
     * Shows the active tool (only one with content can be): its content, and the
     * panel open with its title. Announces a change. The buttons are not touched.
     */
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

    /** The `id` of the tool whose button is, or holds, `node`, if any. */
    #idOf(node: Node): string | null {
        for (const [id, entry] of this.#tools) {
            if (entry.button.contains(node)) return id;
        }
        return null;
    }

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
