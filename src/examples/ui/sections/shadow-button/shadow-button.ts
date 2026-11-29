import '../../shared/layout.css';
import './shadow-button.css';
import { Button, ShadowButton } from '@/ui/buttons';
import type { ExampleSection } from '../section.types';

export const shadowButtonSection: ExampleSection = {
    id: 'shadow-button',
    title: 'Shadow button',
    sourcePath: 'src/ui/buttons/shadow/shadow-button.ts',
    description:
        'The same button, rendered in a shadow root. First row: text, an icon of Font Awesome (a font of the page, shown through a slot), both, the icon at the end and a disabled one. Second row: a page rule that restyles every <code>button</code> inside its box (uppercase, wide letters, a pink shadow) reaches the inner button of the light Button, not the one of the shadow button.',
    render(container) {
        // Same attributes as Button. Text only.
        const textOnly = new ShadowButton();
        textOnly.text = 'Text';

        // Icon only: `icon` takes the class names of an icon, and `title` is
        // the accessible name. The button adds the `<i>` to its own children,
        // with `slot="icon"`, so the page's icon font styles it.
        const iconOnly = new ShadowButton();
        iconOnly.icon = 'fa-solid fa-house';
        iconOnly.title = 'Home';

        const iconAndText = new ShadowButton();
        iconAndText.text = 'Save';
        iconAndText.icon = 'fa-solid fa-floppy-disk';

        const iconAtEnd = new ShadowButton();
        iconAtEnd.text = 'Next';
        iconAtEnd.icon = 'fa-solid fa-arrow-right';
        iconAtEnd.iconPosition = 'end';

        const disabled = new ShadowButton();
        disabled.text = 'Disabled';
        disabled.disabled = true;

        const row = document.createElement('div');
        row.className = 'boxed-row';
        row.append(textOnly, iconOnly, iconAndText, iconAtEnd, disabled);

        // Two buttons in a box where `.leaky button { ... }` applies: the page
        // writes a rule for plain buttons, and it reaches the light Button's
        // inner <button> because that one is in the page's DOM.
        const light = new Button();
        light.text = 'Light DOM';

        const shadow = new ShadowButton();
        shadow.text = 'Shadow DOM';

        const leaky = document.createElement('div');
        leaky.className = 'leaky';
        leaky.append(light, shadow);

        const isolation = document.createElement('div');
        isolation.className = 'boxed-row';
        isolation.append(leaky);

        container.append(row, isolation);
    },
};
