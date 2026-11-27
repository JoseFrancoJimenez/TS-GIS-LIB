import { DISABLED, buildMatrix } from '../shared/matrix';
import type { Variant } from '../shared/matrix';
import type { ExampleSection } from './section.types';

/** Every way the content of a switch can be configured. */
const CONTENTS: Variant[] = [
    { label: 'Label at the end (default)', attrs: { text: 'Label' } },
    {
        label: 'Label at the start',
        attrs: { text: 'Label', 'label-position': 'start' },
    },
    { label: 'No visible text', attrs: { title: 'No visible text' } },
];

const STATES: Variant[] = [
    { label: 'Off', attrs: {} },
    { label: 'On', attrs: { checked: '' } },
    { label: 'Off, disabled', attrs: DISABLED },
    { label: 'On, disabled', attrs: { checked: '', ...DISABLED } },
];

export const switchSection: ExampleSection = {
    id: 'switch',
    title: 'Switch',
    render(container) {
        buildMatrix(container, 'switch-component', STATES, CONTENTS);
    },
};
