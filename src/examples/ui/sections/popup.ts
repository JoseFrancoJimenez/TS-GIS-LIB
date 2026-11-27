import { Popup } from '@/ui/popup';
import { create } from '../shared/matrix';
import type { ExampleSection } from './section.types';

/** A popup that opens next to the point where the page was clicked. */
export const popupSection: ExampleSection = {
    id: 'popup',
    title: 'Popup',
    description:
        'Click the area to open the popup next to the pointer. Near an edge it goes to the other side of the pointer and stays inside the window. Drag it by the handle in its header; the next click puts it back next to the pointer.',
    render(container, signal) {
        const area = create('div', { class: 'stage' });
        area.textContent = 'Click anywhere in this box';
        area.style.cursor = 'crosshair';
        area.style.minHeight = '8rem';
        container.append(area);

        const popup = new Popup();
        popup.label = 'Clicked point';
        popup.movable = true;
        const body = document.createElement('div');
        popup.content = body;
        // Its parent is the area the popup can be dragged in: the whole page.
        document.body.append(popup);
        signal.addEventListener('abort', () => popup.remove());

        area.addEventListener('click', (event) => {
            body.textContent = `x: ${event.clientX}, y: ${event.clientY}`;
            popup.showAt(event.clientX, event.clientY);
        });
    },
};
