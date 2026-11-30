import '../../shared/stage.css';
import type { ExampleSection } from '../section.types';
import { Popup } from '@/ui/popup';
import { DragButton } from '@/widgets/dragButton';

/** A popup that opens next to the point where the box was clicked. */
const popupSection: ExampleSection = {
    id: 'popup',
    title: 'Popup',
    sourcePath: 'src/ui/popup/popup.ts',
    description:
        'Click the box to open the popup next to the pointer. Near an edge it goes to the other side of the pointer and stays inside the box. Drag it by the handle in its header, also inside the box; the next click puts it back next to the pointer.',
    render(container) {
        const area = document.createElement('div');
        area.className = 'stage';
        area.textContent = 'Click anywhere in this box';
        area.style.cursor = 'crosshair';
        container.append(area);

        const popup = new Popup();
        popup.label = 'Clicked point';
        // `showAt()` keeps it inside the box. The box is also its parent, which
        // is the area the handle can drag it in.
        popup.boundary = area;

        // The popup does not move by itself: the page puts a drag button in its
        // header. `target` is the popup that holds it, so it is the popup that
        // moves, not the header.
        const handle = new DragButton();
        handle.icon = 'fa-solid fa-grip-vertical';
        handle.title = 'Move';
        handle.target = 'popup-component';
        popup.addContent(handle, 'actions');

        const body = document.createElement('div');
        popup.content = body;
        area.append(popup);

        area.addEventListener('click', (event) => {
            // A click inside the popup is not a new point.
            if (event.target instanceof Node && popup.contains(event.target)) {
                return;
            }

            body.textContent = `x: ${event.clientX}, y: ${event.clientY}`;
            popup.showAt(event.clientX, event.clientY);
        });
    },
};

export { popupSection };
