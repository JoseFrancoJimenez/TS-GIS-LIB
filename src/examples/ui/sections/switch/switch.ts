import '../../shared/layout.css';
import type { ExampleSection } from '../section.types';
import { Switch } from '@/ui/switch';

const switchSection: ExampleSection = {
    id: 'switch',
    title: 'Switch',
    sourcePath: 'src/ui/switch/switch.ts',
    description:
        'Each switch is in its own box. A click flips it between on and off.',
    render(container) {
        // Off is the default: it has no `checked`. A click flips it and
        // dispatches `change`.
        const off = new Switch();
        off.text = 'Off';

        const on = new Switch();
        on.text = 'On';
        on.checked = true;

        // A disabled switch keeps its state and ignores clicks.
        const offDisabled = new Switch();
        offDisabled.text = 'Off, disabled';
        offDisabled.disabled = true;

        const onDisabled = new Switch();
        onDisabled.text = 'On, disabled';
        onDisabled.checked = true;
        onDisabled.disabled = true;

        const states = document.createElement('div');
        states.className = 'boxed-row';
        states.append(off, on, offDisabled, onDisabled);
        container.append(states);
    },
};

export { switchSection };
