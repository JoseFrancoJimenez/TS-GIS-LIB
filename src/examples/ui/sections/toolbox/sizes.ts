import '../../shared/shell.css';
import './sizes.css';
import { panelTool, pressActiveTool, seeFiles } from '../../shared';
import {
    FORM_OPTIONS,
    LIST_LINES,
    SHORT_TEXT,
    SIZE_NOTES,
    TABLE_ROWS,
} from './sizes.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { MapUIShell } from '@/ui/mapShell';
import { Toolbox } from '@/ui/toolbox';
import type { ToolboxTool } from '@/ui/toolbox';

/** The size a tool needs, written in its own content so it can be checked. */
const sizeNote = (size: string): HTMLElement => {
    const note = document.createElement('small');
    note.className = 'size-note';
    note.textContent = size;
    return note;
};

/** A paragraph. */
const paragraph = (text: string): HTMLElement => {
    const element = document.createElement('p');
    element.textContent = text;
    return element;
};

/** A list of `count` lines. */
const lines = (count: number): HTMLElement => {
    const list = document.createElement('ol');
    list.className = 'size-lines';
    for (let index = 1; index <= count; index++) {
        const item = document.createElement('li');
        item.textContent = `Layer ${index}`;
        list.append(item);
    }
    return list;
};

/** A table of `rows` rows with a few wide columns. */
const table = (rows: number): HTMLElement => {
    const element = document.createElement('table');
    element.className = 'size-table';
    element.innerHTML = `<thead><tr><th>Name</th><th>Type</th><th>Features</th><th>Updated</th></tr></thead>`;
    const body = document.createElement('tbody');
    for (let index = 1; index <= rows; index++) {
        const row = document.createElement('tr');
        row.innerHTML = `<td>Layer ${index}</td><td>Polygon</td><td>${index * 137}</td><td>2026-11-${String(index).padStart(2, '0')}</td>`;
        body.append(row);
    }
    element.append(body);
    return element;
};

/** A block that is taller than any panel: see `.size-block` in `sizes.css`. */
const block = (): HTMLElement => {
    const element = document.createElement('div');
    element.className = 'size-block';
    return element;
};

/** The form: a few fields of different shapes. */
const form = (): HTMLElement => {
    const element = document.createElement('div');
    element.className = 'size-form';

    const input = document.createElement('input');
    input.placeholder = 'A single line';

    const textarea = document.createElement('textarea');
    textarea.rows = 3;
    textarea.placeholder = 'Some lines';

    const select = document.createElement('select');
    for (const text of FORM_OPTIONS) {
        const option = document.createElement('option');
        option.textContent = text;
        select.append(option);
    }

    element.append(input, textarea, select);
    return element;
};

/** Wraps `content` under a note with the size its tool needs. */
const withNote = (size: string, content: HTMLElement): HTMLElement => {
    const wrapper = document.createElement('div');
    wrapper.append(sizeNote(size), content);
    return wrapper;
};

/**
 * Five tools. The size each one needs is not set here but in
 * `sizes.css`, under `.sizes-toolbox[active='<id>']`: the note in each
 * content says it again, so it can be checked against what the panel does.
 */
const sizeTools = (): ToolboxTool[] => {
    const tools = [
        {
            id: 'short',
            title: 'Short text',
            icon: 'fa-solid fa-font',
            size: SIZE_NOTES.short,
            content: paragraph(SHORT_TEXT),
        },
        {
            id: 'list',
            title: 'Long list',
            icon: 'fa-solid fa-list',
            size: SIZE_NOTES.list,
            content: lines(LIST_LINES),
        },
        {
            id: 'table',
            title: 'Wide table',
            icon: 'fa-solid fa-table',
            size: SIZE_NOTES.table,
            content: table(TABLE_ROWS),
        },
        {
            id: 'form',
            title: 'Form',
            icon: 'fa-solid fa-pen',
            size: SIZE_NOTES.form,
            content: form(),
        },
        {
            id: 'tall',
            title: 'Tall block',
            icon: 'fa-solid fa-arrows-up-down',
            size: SIZE_NOTES.tall,
            content: block(),
        },
    ];

    return tools.map(({ id, title, icon, size, content }) =>
        panelTool(id, title, icon, withNote(size, content))
    );
};

interface ToolboxSizesExampleElements extends ElemsRecord {
    toolbox: Toolbox;
}

/**
 * One toolbox with five tools, each with a different content and, in CSS, a
 * different width and max height, to see how the panel behaves with each. The
 * shell and the toolbox are in the markup; the tools are added in
 * `afterRender()`.
 */
class ToolboxSizesExample extends WebComponent<ToolboxSizesExampleElements> {
    static readonly tagName: string = 'toolbox-sizes-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'toolbox-sizes-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/toolbox/sizes.ts';

    /** Adds the tools to the toolbox, and follows which one is open. */
    afterRender(): void {
        const { toolbox } = this.elems;

        const tools = sizeTools();
        for (const tool of tools) toolbox.addTool(tool);
        pressActiveTool(toolbox, tools);
    }

    html(): string {
        const { tagName: shell } = MapUIShell;
        const { tagName: toolbox } = Toolbox;

        return `
            ${seeFiles(ToolboxSizesExample.examplePath)}
            <!-- The box the page resizes; the shell fills it. -->
            <div class="resizable">
                <${shell} class="shell">
                    <${toolbox} class="sizes-toolbox" label="Sizes" slot="topLeft" data-elem="toolbox"></${toolbox}>
                </${shell}>
            </div>
        `;
    }
}

customElements.define(ToolboxSizesExample.tagName, ToolboxSizesExample);

export { ToolboxSizesExample };
