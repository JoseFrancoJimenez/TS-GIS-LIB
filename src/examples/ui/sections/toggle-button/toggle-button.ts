import '../../shared/layout.css';
import '../../shared/demo-icons.css';
import type { ExampleSection } from '../section.types';
import { ToggleButton } from '@/ui/buttons';

const toggleButtonSection: ExampleSection = {
    id: 'toggle-button',
    title: 'Toggle button',
    sourcePath: 'src/ui/buttons/toggle/toggle-button.ts',
    description:
        'Each button is in its own box. A click flips it between on and off; its text and icon are set as in Button. First off and on, then an icon-only toggle, off and on, and last the disabled ones.',
    render(container) {
        // Off is the default: it has no `pressed`.
        const off = new ToggleButton();
        off.text = 'Off';

        // `pressed` is the state. A click flips it and dispatches `change`.
        const on = new ToggleButton();
        on.text = 'On';
        on.pressed = true;

        // With only an icon, the label is fixed and `title` names the button.
        const iconOff = new ToggleButton();
        iconOff.icon = 'demo-icon-layers';
        iconOff.title = 'Layers';

        const iconOn = new ToggleButton();
        iconOn.icon = 'demo-icon-layers';
        iconOn.title = 'Layers';
        iconOn.pressed = true;

        // A disabled toggle keeps its state and ignores clicks.
        const offDisabled = new ToggleButton();
        offDisabled.text = 'Off, disabled';
        offDisabled.disabled = true;

        const onDisabled = new ToggleButton();
        onDisabled.text = 'On, disabled';
        onDisabled.pressed = true;
        onDisabled.disabled = true;

        const row = document.createElement('div');
        row.className = 'boxed-row';
        row.append(off, on, iconOff, iconOn, offDisabled, onDisabled);
        container.append(row);
    },
};

export { toggleButtonSection };
