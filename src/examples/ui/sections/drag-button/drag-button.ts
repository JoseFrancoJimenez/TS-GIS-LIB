import '../../shared/layout.css';
import './drag-button.css';
import { DragButton } from '@/widgets/dragButton';
import type { ExampleSection } from '../section.types';

export const dragButtonSection: ExampleSection = {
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

        const card = document.createElement('div');
        card.className = 'card';
        card.append(handle, 'Drag me');

        const slot = document.createElement('div');
        slot.className = 'slot';
        slot.append(card);

        // Disabled: it does not move anything.
        const disabledHandle = new DragButton();
        disabledHandle.icon = 'fa-solid fa-grip-vertical';
        disabledHandle.title = 'Move (disabled)';
        disabledHandle.disabled = true;

        const disabledCard = document.createElement('div');
        disabledCard.className = 'card';
        disabledCard.append(disabledHandle, 'Disabled');

        const disabledSlot = document.createElement('div');
        disabledSlot.className = 'slot';
        disabledSlot.append(disabledCard);

        const row = document.createElement('div');
        row.className = 'row row-start';
        row.append(slot, disabledSlot);
        container.append(row);
    },
};
