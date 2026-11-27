import { CONTENTS, DISABLED, buildMatrix } from '../shared/matrix';
import type { Variant } from '../shared/matrix';
import type { ExampleSection } from './section.types';

const STATES: Variant[] = [
    { label: 'Collapsed', attrs: { 'aria-expanded': 'false' } },
    { label: 'Expanded', attrs: { 'aria-expanded': 'true' } },
    {
        label: 'Collapsed, disabled',
        attrs: { 'aria-expanded': 'false', ...DISABLED },
    },
    {
        label: 'Expanded, disabled',
        attrs: { 'aria-expanded': 'true', ...DISABLED },
    },
];

export const disclosureButtonSection: ExampleSection = {
    id: 'disclosure-button',
    title: 'Disclosure button',
    description: 'Each button shows or hides the box next to it.',
    render(container) {
        buildMatrix(
            container,
            'disclosure-button-component',
            STATES,
            CONTENTS,
            'target'
        );
    },
};
