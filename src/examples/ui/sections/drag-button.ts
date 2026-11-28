import { BUTTON_STATES, buildMatrix } from '../shared/matrix';
import type { Variant } from '../shared/matrix';
import type { ExampleSection } from './section.types';

/**
 * The drag button has no default icon or title: each one is given explicitly.
 * It is a grip, so one content is enough: the other ways to fill a button
 * (text, icon and text) say nothing about a handle.
 */
const DRAG_CONTENTS: Variant[] = [
    {
        label: 'Grip icon (Font Awesome)',
        attrs: { icon: 'fa-solid fa-grip-vertical', title: 'Move' },
    },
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
