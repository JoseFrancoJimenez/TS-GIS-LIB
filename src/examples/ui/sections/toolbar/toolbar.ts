import '../../shared/shell.css';
import './toolbar.css';
import { Button } from '@/ui/buttons';
import { MapUIShell } from '@/ui/mapShell';
import { Panel } from '@/ui/panel';
import { Toolbar } from '@/ui/toolbar';
import type { ToolbarOrientation } from '@/ui/toolbar';
import { captioned, pair } from '../../shared/pair';
import type { ExampleSection } from '../section.types';

interface Tool {
    icon: string;
    title: string;
    disabled?: boolean;
}

// The tools of each corner. Both shells show the same ones, so the only
// difference between them is the orientation of the toolbars.

/** Top left. Each one also opens a panel. */
const PANEL_TOOLS: (Tool & { text: string })[] = [
    { icon: 'fa-layer-group', title: 'Layers', text: 'Roads, rivers' },
    { icon: 'fa-list', title: 'Legend', text: 'Primary, secondary' },
    { icon: 'fa-magnifying-glass', title: 'Search', text: 'Find a place' },
];

/** Top right. One of them is disabled: the keyboard skips it. */
const VIEW_TOOLS: Tool[] = [
    { icon: 'fa-plus', title: 'Zoom in' },
    { icon: 'fa-minus', title: 'Zoom out' },
    { icon: 'fa-house', title: 'Home (disabled)', disabled: true },
    { icon: 'fa-expand', title: 'Full screen' },
];

/** Bottom left. */
const MEASURE_TOOLS: Tool[] = [
    { icon: 'fa-ruler', title: 'Measure' },
    { icon: 'fa-pen', title: 'Draw' },
    { icon: 'fa-eraser', title: 'Erase' },
];

/** Bottom right. */
const LOCATION_TOOLS: Tool[] = [
    { icon: 'fa-location-crosshairs', title: 'My location' },
    { icon: 'fa-expand', title: 'Full screen' },
    { icon: 'fa-print', title: 'Print' },
];

/** An icon-only button for a toolbar. */
const toolButton = (icon: string, title: string, disabled = false): Button => {
    const button = new Button();
    button.icon = `fa-solid ${icon}`;
    button.title = title;
    button.disabled = disabled;
    return button;
};

/** A toolbar of icon-only buttons. */
const toolbarOf = (
    label: string,
    orientation: ToolbarOrientation,
    tools: Tool[]
): Toolbar => {
    const toolbar = new Toolbar();
    toolbar.label = label;
    toolbar.orientation = orientation;
    for (const { icon, title, disabled } of tools) {
        toolbar.addContent(toolButton(icon, title, disabled));
    }
    return toolbar;
};

/**
 * What a page does with a toolbar to open panels: for each tool it makes a
 * button AND a panel of its own, puts the panel in the shell and opens it on
 * click. The toolbar and the panels know nothing about each other, and neither
 * do they know the shell: it is this function, the composer, that wires them.
 * Returns the toolbar, for the page to put in a corner.
 */
const panelsToolbar = (
    shell: MapUIShell,
    label: string,
    orientation: ToolbarOrientation
): Toolbar => {
    const toolbar = new Toolbar();
    toolbar.label = label;
    toolbar.orientation = orientation;

    const panels: Panel[] = [];
    for (const { icon, title, text } of PANEL_TOOLS) {
        const panel = new Panel();
        panel.label = title;
        const content = document.createElement('p');
        content.textContent = text;
        panel.content = content;
        panels.push(panel);
        shell.addContent(panel);

        const button = toolButton(icon, title);
        button.addEventListener('click', () => panel.toggle());
        toolbar.addContent(button);
    }

    // Opening one panel closes the others: the page does it, not the panels.
    shell.addEventListener('openchange', (event) => {
        const opened = event.target as Panel;
        if (!opened.open) return;
        for (const panel of panels) {
            if (panel !== opened) panel.open = false;
        }
    });

    return toolbar;
};

/**
 * A map shell (with no map) with a vertical toolbar in each of its four
 * corners. A corner stacks what it holds from the edge it is in, and a toolbar
 * in a right corner lines up with the right edge. The top left one opens a
 * panel per tool, beside it.
 */
const verticalShell = (): MapUIShell => {
    const shell = new MapUIShell();
    shell.classList.add('shell');

    shell.addContent(panelsToolbar(shell, 'Panels', 'vertical'), 'topLeft');
    shell.addContent(toolbarOf('View', 'vertical', VIEW_TOOLS), 'topRight');
    shell.addContent(
        toolbarOf('Measure', 'vertical', MEASURE_TOOLS),
        'bottomLeft'
    );
    shell.addContent(
        toolbarOf('Location', 'vertical', LOCATION_TOOLS),
        'bottomRight'
    );

    return shell;
};

/**
 * A map shell (with no map) with a horizontal toolbar in each corner. The top
 * left one opens a panel per tool as well, below it: the `horizontal` class
 * only tells the page's CSS where to put them.
 */
const horizontalShell = (): MapUIShell => {
    const shell = new MapUIShell();
    shell.classList.add('shell', 'horizontal');

    shell.addContent(panelsToolbar(shell, 'Panels', 'horizontal'), 'topLeft');
    shell.addContent(toolbarOf('View', 'horizontal', VIEW_TOOLS), 'topRight');
    shell.addContent(
        toolbarOf('Measure', 'horizontal', MEASURE_TOOLS),
        'bottomLeft'
    );
    shell.addContent(
        toolbarOf('Location', 'horizontal', LOCATION_TOOLS),
        'bottomRight'
    );

    return shell;
};

/**
 * Two map shells (with no map), side by side, with a toolbar in each corner:
 * all vertical in one, all horizontal in the other. A toolbar is only a bar of
 * buttons: it has no panel. In both shells the top left toolbar shows what a
 * composer does with one: it opens a panel per tool. The toolbox (the next
 * section) packages this: a toolbar plus ONE panel that shows the active tool.
 */
export const toolbarSection: ExampleSection = {
    id: 'toolbar',
    title: 'Toolbar',
    sourcePath: 'src/ui/toolbar/toolbar.ts',
    description:
        'A toolbar is only a bar of buttons: it holds no panel. On the left all of them are vertical, on the right all of them are horizontal. In both, the top left one shows what a page does with a toolbar: for each tool it makes a panel of its own, opens it with the button, and closes the others when one opens (the Toolbox below does that with a single panel). Tab enters a toolbar once; arrow keys, Home and End move inside it, and the top right one has a disabled button, which is skipped.',
    render(container) {
        container.append(
            pair(
                captioned(
                    'Vertical toolbars. The top left one opens a panel per tool, beside it.',
                    verticalShell()
                ),
                captioned(
                    'Horizontal toolbars. The top left one opens a panel per tool, below it.',
                    horizontalShell()
                )
            )
        );
    },
};
