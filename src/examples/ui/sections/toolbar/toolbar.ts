import '../../shared/shell.css';
import { Button } from '@/ui/buttons';
import { MapUIShell } from '@/ui/mapShell';
import { Panel } from '@/ui/panel';
import { Toolbar } from '@/ui/toolbar';
import type { ExampleSection } from '../section.types';

const TOOLS = [
    { label: 'Layers', icon: 'fa-layer-group', text: 'Roads, rivers' },
    { label: 'Legend', icon: 'fa-list', text: 'Primary, secondary' },
    { label: 'Search', icon: 'fa-magnifying-glass', text: 'Find a place' },
];

const VIEW_TOOLS = [
    { icon: 'fa-plus', title: 'Zoom in', disabled: false },
    { icon: 'fa-minus', title: 'Zoom out', disabled: false },
    { icon: 'fa-house', title: 'Home (disabled)', disabled: true },
    { icon: 'fa-expand', title: 'Full screen', disabled: false },
];

/** An icon-only button for a toolbar. */
const toolButton = (icon: string, title: string, disabled = false): Button => {
    const button = new Button();
    button.icon = `fa-solid ${icon}`;
    button.title = title;
    button.disabled = disabled;
    return button;
};

/**
 * A map shell (with no map) and two toolbars. A toolbar is only a bar of
 * buttons: it has no panel. The left one is what a composer does with it: for
 * each tool it makes a button AND a panel of its own, and opens the panel on
 * click. The toolbar and the panels know nothing about each other. The toolbox
 * (the next sections) packages this: a toolbar plus ONE panel that shows the
 * active tool.
 */
export const toolbarSection: ExampleSection = {
    id: 'toolbar',
    title: 'Toolbar',
    description:
        'A toolbar is only a bar of buttons: it holds no panel. The left one shows what a page does with it: for each tool it makes a panel of its own, opens it with the button, and closes the others when one opens (the Toolbox below does that with a single panel). Tab enters a toolbar once; arrow keys, Home and End move inside it. The right one is horizontal and has a disabled button, which is skipped.',
    render(container) {
        const shell = new MapUIShell();
        shell.classList.add('shell');

        const left = new Toolbar();
        left.label = 'Panels';
        const right = new Toolbar();
        right.label = 'View';
        right.orientation = 'horizontal';

        const panels: Panel[] = [];
        for (const { label, icon, text } of TOOLS) {
            const panel = new Panel();
            panel.label = label;
            const content = document.createElement('p');
            content.textContent = text;
            panel.content = content;
            panels.push(panel);
            shell.addContent(panel);

            const button = toolButton(icon, label);
            button.addEventListener('click', () => panel.toggle());
            left.addContent(button);
        }

        for (const { icon, title, disabled } of VIEW_TOOLS) {
            right.addContent(toolButton(icon, title, disabled));
        }

        shell.addContent(left, 'topLeft');
        shell.addContent(right, 'topRight');

        shell.addEventListener('openchange', (event) => {
            const opened = event.target as Panel;
            if (!opened.open) return;
            for (const panel of panels) {
                if (panel !== opened) panel.open = false;
            }
        });

        container.append(shell);
    },
};
