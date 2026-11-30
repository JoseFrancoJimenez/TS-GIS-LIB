import '../../shared/layout.css';
import '../../shared/demo-icons.css';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';

/**
 * The ways to fill a button, and two disabled ones, each in its own box. The
 * buttons are in the markup, with their attributes: `text`, `icon`, `title`,
 * `icon-position` and `disabled`.
 */
class ButtonExample extends WebComponent {
    static readonly tagName: string = 'button-example';
    static readonly rootClass: RootClasses = ['ui-example', 'button-example'];
    static readonly title: string = 'Button';
    static readonly sourcePath: string = 'src/ui/buttons/base/button.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/button/button.ts';
    static readonly description: string =
        'Each button is in its own box. First the ways to fill a button (text, icon, or both), then two disabled buttons.';

    html(): string {
        const { tagName: button } = Button;

        return `
            <div class="boxed-row">
                <!-- Text only. -->
                <${button} text="Text"></${button}>

                <!-- Icon only. With no visible text, \`title\` is the accessible
                     name (and the tooltip). \`icon\` takes the class names of an
                     icon. -->
                <${button} icon="demo-icon-layers" title="Layers"></${button}>

                <!-- Icon and text. The icon goes before the text by default. -->
                <${button} text="Save" icon="demo-icon-save"></${button}>

                <!-- The icon after the text. -->
                <${button} text="Next" icon="demo-icon-next" icon-position="end"></${button}>

                <!-- Disabled: it does not take focus or clicks. -->
                <${button} text="Disabled" disabled></${button}>
                <${button} icon="demo-icon-layers" title="Layers (disabled)" disabled></${button}>
            </div>
        `;
    }
}

customElements.define(ButtonExample.tagName, ButtonExample);

export { ButtonExample };
