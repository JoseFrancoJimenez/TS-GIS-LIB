import '../../shared/shell.css';
import './map-tools.css';
import { actionTool, panelTool, pressActiveTool } from '../../shared/tools';
import { MapUIShell } from '@/ui/mapShell';
import { Toolbox } from '@/ui/toolbox';

const text = (message: string): HTMLElement => {
    const paragraph = document.createElement('p');
    paragraph.style.margin = '0';
    paragraph.textContent = message;
    return paragraph;
};

/** A field to type in: its text survives switching tools. */
const notes = (): HTMLElement => {
    const field = document.createElement('textarea');
    field.rows = 4;
    field.placeholder = 'Type here, then switch tool';
    field.style.width = '100%';
    field.style.boxSizing = 'border-box';
    return field;
};

/**
 * Two toolboxes on a map shell (with no map). Each one is a toolbar and ONE
 * panel that shows the tool that was clicked, so the panel changes size
 * (a tool can need its own width, in CSS) but never moves. Unlike the toolbar
 * section, where the page makes a panel for every tool and wires each one, a
 * toolbox holds the panel and places it beside the toolbar. The first one also
 * has an action: a button that opens nothing.
 */
const mapTools = (): HTMLElement => {
    const shell = new MapUIShell();
    shell.classList.add('shell');

    const home = actionTool('home', 'Home', 'fa-solid fa-house');
    const homeNote = document.createElement('small');
    let clicks = 0;
    home.button.addEventListener('click', () => {
        homeNote.textContent = `Home clicked ${++clicks} time${clicks === 1 ? '' : 's'}.`;
    });

    const leftTools = [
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
    const left = new Toolbox();
    left.classList.add('demo-toolbox');
    left.label = 'Map tools';
    for (const tool of leftTools) left.addTool(tool);
    pressActiveTool(left, leftTools);

    const rightTools = [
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
    const right = new Toolbox();
    right.label = 'View';
    right.orientation = 'horizontal';
    right.placement = 'below';
    right.alignment = 'end';
    for (const tool of rightTools) right.addTool(tool);
    pressActiveTool(right, rightTools);

    shell.addContent(left, 'topLeft');
    shell.addContent(right, 'topRight');

    // The box the page resizes; the shell fills it.
    const frame = document.createElement('div');
    frame.className = 'resizable';
    frame.append(shell);

    const example = document.createElement('div');
    example.append(frame, homeNote);
    return example;
};

export { mapTools };
