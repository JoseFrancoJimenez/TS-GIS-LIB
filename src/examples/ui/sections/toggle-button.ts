import { DISABLED, buildMatrix } from '../shared/matrix';
import type { Variant } from '../shared/matrix';
import type { ExampleSection } from './section.types';

const STATES: Variant[] = [
    { label: 'Off', attrs: {} },
    { label: 'On', attrs: { pressed: '' } },
    { label: 'Off, disabled', attrs: DISABLED },
    { label: 'On, disabled', attrs: { pressed: '', ...DISABLED } },
];

export const toggleButtonSection: ExampleSection = {
    id: 'toggle-button',
    title: 'Toggle button',
    render(container) {
        buildMatrix(container, 'toggle-button-component', STATES);
    },
};
