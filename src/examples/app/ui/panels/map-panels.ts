import './map-panels.css';
import { Button } from '@/ui/buttons';
import { Panel } from '@/ui/panel';
import { Toolbar } from '@/ui/toolbar';

interface MapPanels {
    /** The toolbar with the panels beside it: add it to the shell. */
    element: HTMLElement;
    /** Adds a line to the clicks panel, newest first. */
    addClick(text: string): void;
}

const createPanel = (label: string, content: HTMLElement): Panel => {
    const panel = new Panel();
    panel.label = label;
    panel.content = content;
    panel.classList.add('map-panel');
    return panel;
};

/**
 * Builds a toolbar with a button for each of two panels (help, and the
 * clicks). The panels sit in the same box as the toolbar, so they open right
 * beside it wherever the box goes. Only one is open at a time: this function
 * decides that, the panels do not know about each other.
 */
const createMapPanels = (): MapPanels => {
    const help = document.createElement('p');
    help.textContent =
        'Click the map to see the coordinates. Use the buttons of the other toolbar to jump to a place.';

    const clicks = document.createElement('ol');
    clicks.className = 'map-panel__clicks';
    const placeholder = document.createElement('li');
    placeholder.textContent = 'No clicks yet';
    clicks.append(placeholder);

    const tools = [
        {
            icon: 'fa-solid fa-circle-info',
            panel: createPanel('Help', help),
        },
        {
            icon: 'fa-solid fa-clock-rotate-left',
            panel: createPanel('Clicks', clicks),
        },
    ];

    const toolbar = new Toolbar();
    toolbar.label = 'Panels';

    const element = document.createElement('div');
    element.className = 'map-panels';
    element.append(toolbar);

    for (const { icon, panel } of tools) {
        const button = new Button();
        button.title = panel.label;
        button.icon = icon;
        button.addEventListener('click', () => panel.toggle());
        toolbar.addContent(button);
        element.append(panel);
    }

    element.addEventListener('openchange', (event) => {
        const opened = event.target as Panel;
        if (!opened.open) return;
        for (const { panel } of tools) {
            if (panel !== opened) panel.open = false;
        }
    });

    return {
        element,
        addClick(text) {
            placeholder.remove();
            const item = document.createElement('li');
            item.textContent = text;
            clicks.prepend(item);
        },
    };
};

export { createMapPanels };
export type { MapPanels };
