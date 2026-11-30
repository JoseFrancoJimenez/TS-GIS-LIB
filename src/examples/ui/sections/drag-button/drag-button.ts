import '../../shared/layout.css';
import './drag-button.css';
import type { ExampleSection } from '../section.types';
import { DragButton } from '@/widgets/dragButton';

/** A card with the handle and a text, in the slot it is dragged inside. */
const slotWith = (handle: DragButton, text: string): HTMLElement => {
    const card = document.createElement('div');
    card.className = 'card';
    card.append(handle, text);

    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.append(card);
    return slot;
};

const dragButtonSection: ExampleSection = {
    id: 'drag-button',
    title: 'Drag button',
    sourcePath: 'src/widgets/dragButton/drag-button.ts',
    description:
        'Drag the button to move its card inside the dashed area, or focus it and use the arrow keys (Shift for bigger steps). The second one is disabled.',
    render(container) {
        // A drag button has no default icon or title: give it both. It moves
        // its parent (here, the card) and keeps it inside the parent's own
        // parent (here, the slot). Every move ends with a `change` event.
        const handle = new DragButton();
        handle.icon = 'fa-solid fa-grip-vertical';
        handle.title = 'Move';

        // Disabled: it does not move anything.
        const disabledHandle = new DragButton();
        disabledHandle.icon = 'fa-solid fa-grip-vertical';
        disabledHandle.title = 'Move (disabled)';
        disabledHandle.disabled = true;

        const row = document.createElement('div');
        row.className = 'row row-start';
        row.append(
            slotWith(handle, 'Drag me'),
            slotWith(disabledHandle, 'Disabled')
        );
        container.append(row);
    },
};

export { dragButtonSection };
