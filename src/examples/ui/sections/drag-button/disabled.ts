import './drag-button.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { DragButton } from '@/widgets/dragButton';

/** A disabled drag button: it moves nothing. */
class DragButtonDisabledExample extends WebComponent {
    static readonly tagName: string = 'drag-button-disabled-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'drag-button-disabled-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/drag-button/disabled.ts';

    html(): string {
        const { tagName: handle } = DragButton;

        return `
            ${seeFiles(DragButtonDisabledExample.examplePath)}
            <div class="drag-area">
                <div class="card">
                    <!-- Disabled: it does not move anything. -->
                    <${handle} icon="fa-solid fa-grip-vertical" title="Move (disabled)" disabled></${handle}>
                    Disabled
                </div>
            </div>
        `;
    }
}

customElements.define(
    DragButtonDisabledExample.tagName,
    DragButtonDisabledExample
);

export { DragButtonDisabledExample };
