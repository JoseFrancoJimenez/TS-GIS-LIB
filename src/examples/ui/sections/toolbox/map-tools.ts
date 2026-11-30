import '../../shared/shell.css';
import './map-tools.css';
import { actionTool, panelTool, pressActiveTool, seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { MapUIShell } from '@/ui/mapShell';
import { Toolbox } from '@/ui/toolbox';

const text = (message: string): HTMLElement => {
    const paragraph = document.createElement('p');
    paragraph.className = 'tool-text';
    paragraph.textContent = message;
    return paragraph;
};

/** A field to type in: its text survives switching tools. */
const notes = (): HTMLElement => {
    const field = document.createElement('textarea');
    field.className = 'tool-notes';
    field.rows = 4;
    field.placeholder = 'Type here, then switch tool';
    return field;
};

interface ToolboxMapToolsExampleElements extends ElemsRecord {
    left: Toolbox;
    right: Toolbox;
    homeNote: HTMLElement;
}

/**
 * Two toolboxes on a map shell (with no map). Each one is a toolbar and ONE
 * panel that shows the tool that was clicked, so the panel changes size (a tool
 * can need its own width, in CSS) but never moves. Unlike the toolbar example,
 * where the page makes a panel for every tool and wires each one, a toolbox
 * holds the panel and places it beside the toolbar. The first one also has an
 * action: a button that opens nothing.
 *
 * The shell and the toolboxes are in the markup, with their attributes; the
 * tools (a button and its content) are added in `afterRender()`.
 */
class ToolboxMapToolsExample extends WebComponent<ToolboxMapToolsExampleElements> {
    static readonly tagName: string = 'toolbox-map-tools-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'toolbox-map-tools-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/toolbox/map-tools.ts';

    #clicks = 0;

    /** Adds the tools to the toolboxes, and follows which one is open. */
    afterRender(): void {
        this.#setUpLeft();
        this.#setUpRight();
    }

    html(): string {
        const { tagName: shell } = MapUIShell;
        const { tagName: toolbox } = Toolbox;

        return `
            ${seeFiles(ToolboxMapToolsExample.examplePath)}
            <!-- The box the page resizes; the shell fills it. -->
            <div class="resizable">
                <${shell} class="shell">
                    <${toolbox} class="demo-toolbox" label="Map tools" slot="topLeft" data-elem="left"></${toolbox}>
                    <${toolbox}
                        label="View"
                        orientation="horizontal"
                        placement="below"
                        alignment="end"
                        slot="topRight"
                        data-elem="right"
                    ></${toolbox}>
                </${shell}>
            </div>
            <small data-elem="homeNote"></small>
        `;
    }

    #setUpLeft(): void {
        const { left } = this.elems;

        const home = actionTool('home', 'Home', 'fa-solid fa-house');
        home.button.addEventListener('click', this.#onHomeClick);

        const tools = [
            home,
            panelTool(
                'layers',
                'Layers',
                'fa-solid fa-layer-group',
                text('Roads, rivers and buildings.')
            ),
            panelTool('notes', 'Notes', 'fa-solid fa-pen', notes()),
            panelTool(
                'table',
                'Table (wide)',
                'fa-solid fa-table',
                text('A tool with a wider panel: 20rem, set in CSS.')
            ),
        ];
        for (const tool of tools) left.addTool(tool);
        pressActiveTool(left, tools);
    }

    #setUpRight(): void {
        const { right } = this.elems;

        const tools = [
            panelTool(
                'legend',
                'Legend',
                'fa-solid fa-list',
                text('This one is horizontal and opens below.')
            ),
            panelTool(
                'search',
                'Search',
                'fa-solid fa-magnifying-glass',
                text('Find a place.')
            ),
        ];
        for (const tool of tools) right.addTool(tool);
        pressActiveTool(right, tools);
    }

    #onHomeClick = (): void => {
        this.#clicks += 1;
        this.elems.homeNote.textContent = `Home clicked ${this.#clicks} time${this.#clicks === 1 ? '' : 's'}.`;
    };
}

customElements.define(ToolboxMapToolsExample.tagName, ToolboxMapToolsExample);

export { ToolboxMapToolsExample };
