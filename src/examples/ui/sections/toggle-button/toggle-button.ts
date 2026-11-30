import '../../shared/layout.css';
import '../../shared/demo-icons.css';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { ToggleButton } from '@/ui/buttons';

/**
 * Toggle buttons, each in its own box, off and on, with an icon, and disabled.
 * The state is the `pressed` attribute.
 */
class ToggleButtonExample extends WebComponent {
    static readonly tagName: string = 'toggle-button-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'toggle-button-example',
    ];
    static readonly title: string = 'Toggle button';
    static readonly sourcePath: string =
        'src/ui/buttons/toggle/toggle-button.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/toggle-button/toggle-button.ts';
    static readonly description: string =
        'Each button is in its own box. A click flips it between on and off; its text and icon are set as in Button. First off and on, then an icon-only toggle, off and on, and last the disabled ones.';

    html(): string {
        const { tagName: toggle } = ToggleButton;

        return `
            <div class="boxed-row">
                <!-- Off is the default: it has no \`pressed\`. -->
                <${toggle} text="Off"></${toggle}>

                <!-- \`pressed\` is the state. A click flips it and dispatches
                     \`change\`. -->
                <${toggle} text="On" pressed></${toggle}>

                <!-- With only an icon, the label is fixed and \`title\` names the
                     button. -->
                <${toggle} icon="demo-icon-layers" title="Layers"></${toggle}>
                <${toggle} icon="demo-icon-layers" title="Layers" pressed></${toggle}>

                <!-- A disabled toggle keeps its state and ignores clicks. -->
                <${toggle} text="Off, disabled" disabled></${toggle}>
                <${toggle} text="On, disabled" pressed disabled></${toggle}>
            </div>
        `;
    }
}

customElements.define(ToggleButtonExample.tagName, ToggleButtonExample);

export { ToggleButtonExample };
