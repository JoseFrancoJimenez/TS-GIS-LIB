import { BUTTON_STATES, CONTENTS, buildMatrix } from '../shared/matrix';
import type { Variant } from '../shared/matrix';
import type { ExampleSection } from './section.types';

/** The drag button has no default icon or title: each one is given explicitly. */
const DRAG_CONTENTS: Variant[] = [
    {
        label: 'Grip icon (Font Awesome)',
        attrs: { icon: 'fa-solid fa-grip-vertical', title: 'Move' },
    },
    ...CONTENTS,
];

export const dragButtonSection: ExampleSection = {
    id: 'drag-button',
    title: 'Drag button',
    description:
        'Drag the button to move its card inside the dashed area, or focus it and use the arrow keys (Shift for bigger steps).',
    render(container) {
        buildMatrix(
            container,
            'drag-button-component',
            BUTTON_STATES,
            DRAG_CONTENTS,
            'card'
        );
    },
};
