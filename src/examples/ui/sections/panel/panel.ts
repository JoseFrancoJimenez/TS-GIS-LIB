import '../../shared/layout.css';
import '../../shared/stage.css';
import type { ExampleSection } from '../section.types';
import { Button } from '@/ui/buttons';
import { Panel } from '@/ui/panel';

const PANELS = [
    { label: 'Layers', items: ['Roads', 'Rivers', 'Buildings'] },
    { label: 'Legend', items: ['Primary', 'Secondary', 'Tertiary'] },
];

const list = (items: string[]): HTMLElement => {
    const element = document.createElement('ul');
    element.style.margin = '0';
    element.style.paddingLeft = '1.25rem';
    element.append(
        ...items.map((text) => {
            const item = document.createElement('li');
            item.textContent = text;
            return item;
        })
    );
    return element;
};

/** Two panels, each opened by a button. Opening one closes the other. */
const panelSection: ExampleSection = {
    id: 'panel',
    title: 'Panel',
    sourcePath: 'src/ui/panel/panel.ts',
    description:
        'Opening one panel closes the other (the page does it, not the panel). Escape or the close button closes the open one.',
    render(container) {
        const controls = document.createElement('div');
        controls.className = 'row';
        const stage = document.createElement('div');
        stage.className = 'stage';
        container.append(controls, stage);

        const panels: Panel[] = [];
        for (const { label, items } of PANELS) {
            const panel = new Panel();
            panel.label = label;
            panel.content = list(items);
            panel.open = label === 'Layers';
            panel.style.setProperty('--panel-width', '14rem');
            panels.push(panel);
            stage.append(panel);

            const button = new Button();
            button.text = label;
            button.addEventListener('click', () => panel.toggle());
            controls.append(button);
        }

        // Whoever manages the panels decides how they relate to each other.
        stage.addEventListener('openchange', (event) => {
            const opened = event.target as Panel;
            if (!opened.open) return;
            for (const panel of panels) {
                if (panel !== opened) panel.open = false;
            }
        });
    },
};

export { panelSection };
