import '../../shared/layout.css';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Switch } from '@/ui/switch';

/**
 * Switches, each in its own box, off and on, and disabled. The state is the
 * `checked` attribute.
 */
class SwitchExample extends WebComponent {
    static readonly tagName: string = 'switch-example';
    static readonly rootClass: RootClasses = ['ui-example', 'switch-example'];
    static readonly title: string = 'Switch';
    static readonly sourcePath: string = 'src/ui/switch/switch.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/switch/switch.ts';
    static readonly description: string =
        'Each switch is in its own box. A click flips it between on and off.';

    html(): string {
        const { tagName: toggle } = Switch;

        return `
            <div class="boxed-row">
                <!-- Off is the default: it has no \`checked\`. A click flips it
                     and dispatches \`change\`. -->
                <${toggle} text="Off"></${toggle}>
                <${toggle} text="On" checked></${toggle}>

                <!-- A disabled switch keeps its state and ignores clicks. -->
                <${toggle} text="Off, disabled" disabled></${toggle}>
                <${toggle} text="On, disabled" checked disabled></${toggle}>
            </div>
        `;
    }
}

customElements.define(SwitchExample.tagName, SwitchExample);

export { SwitchExample };
