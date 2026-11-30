import '../../shared/layout.css';
import '../../shared/demo-icons.css';
import type { ExampleSection } from '../section.types';
import { Button } from '@/ui/buttons';

const buttonSection: ExampleSection = {
    id: 'button',
    title: 'Button',
    sourcePath: 'src/ui/buttons/base/button.ts',
    description:
        'Each button is in its own box. First the ways to fill a button (text, icon, or both), then two disabled buttons.',
    render(container) {
        // Text only.
        const textOnly = new Button();
        textOnly.text = 'Text';

        // Icon only. With no visible text, `title` is the accessible name (and
        // the tooltip). `icon` takes the class names of an icon.
        const iconOnly = new Button();
        iconOnly.icon = 'demo-icon-layers';
        iconOnly.title = 'Layers';

        // Icon and text. The icon goes before the text by default.
        const iconAndText = new Button();
        iconAndText.text = 'Save';
        iconAndText.icon = 'demo-icon-save';

        // The icon after the text.
        const iconAtEnd = new Button();
        iconAtEnd.text = 'Next';
        iconAtEnd.icon = 'demo-icon-next';
        iconAtEnd.iconPosition = 'end';

        // Disabled: it does not take focus or clicks.
        const disabledText = new Button();
        disabledText.text = 'Disabled';
        disabledText.disabled = true;

        const disabledIcon = new Button();
        disabledIcon.icon = 'demo-icon-layers';
        disabledIcon.title = 'Layers (disabled)';
        disabledIcon.disabled = true;

        const row = document.createElement('div');
        row.className = 'boxed-row';
        row.append(
            textOnly,
            iconOnly,
            iconAndText,
            iconAtEnd,
            disabledText,
            disabledIcon
        );
        container.append(row);
    },
};

export { buttonSection };
