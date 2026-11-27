import { BUTTON_STATES, buildMatrix } from '../shared/matrix';
import type { ExampleSection } from './section.types';

export const buttonSection: ExampleSection = {
    id: 'button',
    title: 'Button',
    render(container) {
        buildMatrix(container, 'button-component', BUTTON_STATES);
    },
};
