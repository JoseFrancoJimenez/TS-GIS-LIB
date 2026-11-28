import { MapUIShell } from '@/ui/mapShell';
import { Toolbox } from '@/ui/toolbox';
import { create } from '../shared/matrix';
import type { ExampleSection } from './section.types';

const text = (message: string): HTMLElement => {
    const paragraph = document.createElement('p');
    paragraph.style.margin = '0';
    paragraph.textContent = message;
    return paragraph;
};

/** A field to type in: its text survives switching tools. */
const notes = (): HTMLElement =>
    create('textarea', {
        rows: '4',
        placeholder: 'Type here, then switch tool',
        style: 'width: 100%; box-sizing: border-box',
    });

/**
 * Two toolboxes on a map shell (with no map). Each one is a toolbar and one
 * panel that shows the tool that was clicked, so the panel changes size
 * (a tool can ask for its own width) but never moves.
 */
export const toolboxSection: ExampleSection = {
    id: 'toolbox',
    title: 'Toolbox',
    description:
        'A toolbar and the panel of its active tool. Click the active tool, the close button or press Escape to close it. The notes keep what you type while another tool is open; the wide tool asks for a wider panel.',
    render(container) {
        const shell = new MapUIShell();
        shell.classList.add('shell');

        const left = new Toolbox();
        left.label = 'Map tools';
        left.addTool({
            id: 'layers',
            title: 'Layers',
            icon: 'fa-solid fa-layer-group',
            content: text('Roads, rivers and buildings.'),
        });
        left.addTool({
            id: 'notes',
            title: 'Notes',
            icon: 'fa-solid fa-pen',
            content: notes(),
        });
        left.addTool({
            id: 'table',
            title: 'Table (wide)',
            icon: 'fa-solid fa-table',
            content: text('A tool that asks for a wider panel, 26rem.'),
            width: '26rem',
        });

        const right = new Toolbox();
        right.label = 'View';
        right.orientation = 'horizontal';
        right.placement = 'below';
        right.alignment = 'end';
        right.addTool({
            id: 'legend',
            title: 'Legend',
            icon: 'fa-solid fa-list',
            content: text('This one is horizontal and opens below.'),
        });
        right.addTool({
            id: 'search',
            title: 'Search',
            icon: 'fa-solid fa-magnifying-glass',
            content: text('Find a place.'),
        });

        shell.addContent(left, 'topLeft');
        shell.addContent(right, 'topRight');
        container.append(shell);
    },
};
