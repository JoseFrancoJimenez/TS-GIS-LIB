import '../../shared/layout.css';
import { DragButtonDisabledExample } from './disabled';
import { DragButtonEnabledExample } from './enabled';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Drag buttons, each in a card that it moves inside a dashed area. The second
 * one is disabled. Each one is a web component of its own, put in the markup
 * here.
 */
class DragButtonExample extends WebComponent {
    static readonly tagName: string = 'drag-button-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'drag-button-example',
    ];
    static readonly title: string = 'Drag button';
    static readonly sourcePath: string =
        'src/widgets/dragButton/drag-button.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/drag-button/drag-button.ts';
    static readonly description: string =
        'Drag the button to move its card inside the dashed area, or focus it and use the arrow keys (Shift for bigger steps). The second one is disabled.';

    html(): string {
        const { tagName: enabled } = DragButtonEnabledExample;
        const { tagName: disabled } = DragButtonDisabledExample;

        return `
            <div class="row row-start">
                <${enabled}></${enabled}>
                <${disabled}></${disabled}>
            </div>
        `;
    }
}

customElements.define(DragButtonExample.tagName, DragButtonExample);

export { DragButtonExample };
