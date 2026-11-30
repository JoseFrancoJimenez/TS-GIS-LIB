import '../../shared/shell.css';
import './sizes.css';
import { panelTool, pressActiveTool } from '../../shared/tools';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { MapUIShell } from '@/ui/mapShell';
import { Toolbox } from '@/ui/toolbox';
import type { ToolboxTool } from '@/ui/toolbox';

/** The size a tool needs, written in its own content so it can be checked. */
const sizeNote = (size: string): HTMLElement => {
    const note = document.createElement('small');
    note.style.display = 'block';
    note.style.marginBottom = '0.5rem';
    note.style.color = '#667';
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
    list.style.margin = '0';
    list.style.paddingLeft = '1.25rem';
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
    element.style.borderCollapse = 'collapse';
    element.style.width = '100%';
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

/** A block that is `height` tall, whatever it holds. */
const block = (height: string): HTMLElement => {
    const element = document.createElement('div');
    element.style.height = height;
    element.style.border = '1px dashed #99a';
    element.style.borderRadius = '4px';
    element.style.background =
        'repeating-linear-gradient(#eef 0 1rem, #fff 1rem 2rem)';
    return element;
};

/** The form: a few fields of different shapes. */
const form = (): HTMLElement => {
    const element = document.createElement('div');
    element.style.display = 'grid';
    element.style.gap = '0.5rem';

    const input = document.createElement('input');
    input.placeholder = 'A single line';

    const textarea = document.createElement('textarea');
    textarea.rows = 3;
    textarea.placeholder = 'Some lines';

    const select = document.createElement('select');
    for (const text of ['One', 'Two', 'Three']) {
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
            size: 'width: default · max-height: none',
            content: paragraph(
                'Just a line. The panel keeps the default width and is as tall as this.'
            ),
        },
        {
            id: 'list',
            title: 'Long list',
            icon: 'fa-solid fa-list',
            size: 'width: default · max-height: 8rem',
            content: lines(30),
        },
        {
            id: 'table',
            title: 'Wide table',
            icon: 'fa-solid fa-table',
            size: 'width: 30rem · max-height: 12rem',
            content: table(20),
        },
        {
            id: 'form',
            title: 'Form',
            icon: 'fa-solid fa-pen',
            size: 'width: 20rem · max-height: none',
            content: form(),
        },
        {
            id: 'tall',
            title: 'Tall block',
            icon: 'fa-solid fa-arrows-up-down',
            size: 'width: 12rem · max-height: 20rem',
            content: block('40rem'),
        },
    ];

    return tools.map(({ id, title, icon, size, content }) =>
        panelTool(id, title, icon, withNote(size, content))
    );
};

interface SizesExampleElements extends ElemsRecord {
    toolbox: Toolbox;
}

/**
 * One toolbox with five tools, each with a different content and, in CSS, a
 * different width and max height, to see how the panel behaves with each. The
 * shell and the toolbox are in the markup; the tools are added in
 * `afterRender()`.
 */
class SizesExample extends WebComponent<SizesExampleElements> {
    static readonly tagName: string = 'sizes-example';
    static readonly rootClass: RootClasses = 'ui-example';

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
            <!-- The box the page resizes; the shell fills it. -->
            <div class="resizable">
                <${shell} class="shell">
                    <${toolbox} class="sizes-toolbox" label="Sizes" slot="topLeft" data-elem="toolbox"></${toolbox}>
                </${shell}>
            </div>
        `;
    }
}

customElements.define(SizesExample.tagName, SizesExample);

export { SizesExample };
