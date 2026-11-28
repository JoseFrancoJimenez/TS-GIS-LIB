import { MapUIShell } from '@/ui/mapShell';
import { Toolbox } from '@/ui/toolbox';
import type { ToolboxTool } from '@/ui/toolbox';
import { create } from '../shared/matrix';
import type { ExampleSection } from './section.types';

/** A size a tool asks for, shown in its own content so it can be checked. */
const sizeNote = ({ width, maxHeight }: Partial<ToolboxTool>): HTMLElement => {
    const note = create('small');
    note.style.display = 'block';
    note.style.marginBottom = '0.5rem';
    note.style.color = '#667';
    note.textContent = `width: ${width ?? 'default'} · max-height: ${maxHeight ?? 'none'}`;
    return note;
};

/** A list of `count` lines. */
const lines = (count: number): HTMLElement => {
    const list = create('ol');
    list.style.margin = '0';
    list.style.paddingLeft = '1.25rem';
    for (let index = 1; index <= count; index++) {
        const item = create('li');
        item.textContent = `Layer ${index}`;
        list.append(item);
    }
    return list;
};

/** A table of `rows` rows with a few wide columns. */
const table = (rows: number): HTMLElement => {
    const element = create('table');
    element.style.borderCollapse = 'collapse';
    element.style.width = '100%';
    element.innerHTML = `<thead><tr><th>Name</th><th>Type</th><th>Features</th><th>Updated</th></tr></thead>`;
    const body = create('tbody');
    for (let index = 1; index <= rows; index++) {
        const row = create('tr');
        row.innerHTML = `<td>Layer ${index}</td><td>Polygon</td><td>${index * 137}</td><td>2026-11-${String(index).padStart(2, '0')}</td>`;
        body.append(row);
    }
    element.append(body);
    return element;
};

/** A block that is `height` tall, whatever it holds. */
const block = (height: string): HTMLElement => {
    const element = create('div');
    element.style.height = height;
    element.style.border = '1px dashed #99a';
    element.style.borderRadius = '4px';
    element.style.background =
        'repeating-linear-gradient(#eef 0 1rem, #fff 1rem 2rem)';
    return element;
};

/** The form: a few fields of different shapes. */
const form = (): HTMLElement => {
    const element = create('div');
    element.style.display = 'grid';
    element.style.gap = '0.5rem';
    element.append(
        create('input', { placeholder: 'A single line' }),
        create('textarea', { rows: '3', placeholder: 'Some lines' }),
        create('select')
    );
    return element;
};

/** Wraps `content` under the note with the size its tool asks for. */
const withNote = (
    size: Partial<ToolboxTool>,
    content: HTMLElement
): HTMLElement => {
    const wrapper = create('div');
    wrapper.append(sizeNote(size), content);
    return wrapper;
};

/** Five tools: each one asks for another width and another max height. */
const toolsFor = (): ToolboxTool[] => {
    const sizes: Array<[Partial<ToolboxTool>, () => HTMLElement]> = [
        [{}, () => create('p')],
        [{ maxHeight: '8rem' }, () => lines(30)],
        [{ width: '30rem', maxHeight: '12rem' }, () => table(20)],
        [{ width: '20rem' }, form],
        [{ width: '12rem', maxHeight: '20rem' }, () => block('40rem')],
    ];
    const meta = [
        { id: 'short', title: 'Short text', icon: 'fa-solid fa-font' },
        { id: 'list', title: 'Long list', icon: 'fa-solid fa-list' },
        { id: 'table', title: 'Wide table', icon: 'fa-solid fa-table' },
        { id: 'form', title: 'Form', icon: 'fa-solid fa-pen' },
        { id: 'tall', title: 'Tall block', icon: 'fa-solid fa-arrows-up-down' },
    ];

    return meta.map((tool, index) => {
        const [size, content] = sizes[index];
        const element = content();
        if (tool.id === 'short') {
            element.textContent =
                'Just a line. The panel keeps the default width and is as tall as this.';
        }
        if (tool.id === 'form') {
            element.querySelector('select')?.append(
                ...['One', 'Two', 'Three'].map((text) => {
                    const option = create('option');
                    option.textContent = text;
                    return option;
                })
            );
        }
        return { ...tool, ...size, content: withNote(size, element) };
    });
};

/**
 * One toolbox with five tools, each with a different content and a different
 * `width` and `maxHeight`, to see how the panel behaves with each.
 */
export const toolboxSizesSection: ExampleSection = {
    id: 'toolbox-sizes',
    title: 'Toolbox: sizes',
    description:
        'Five tools with different contents. Each one says its own width and max-height (shown inside it): the panel follows them when you switch, and a content taller than its max-height scrolls.',
    render(container) {
        const shell = new MapUIShell();
        shell.classList.add('shell', 'shell-tall');

        const toolbox = new Toolbox();
        toolbox.label = 'Sizes';
        for (const tool of toolsFor()) toolbox.addTool(tool);

        shell.addContent(toolbox, 'topLeft');
        container.append(shell);
    },
};
