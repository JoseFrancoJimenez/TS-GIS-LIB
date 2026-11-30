import './drag-button.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { DragButton } from '@/widgets/dragButton';

/** A drag button that moves its card inside a dashed area. */
class DragButtonEnabledExample extends WebComponent {
    static readonly tagName: string = 'drag-button-enabled-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'drag-button-enabled-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/drag-button/enabled.ts';

    html(): string {
        const { tagName: handle } = DragButton;

        return `
            ${seeFiles(DragButtonEnabledExample.examplePath)}
            <div class="drag-area">
                <div class="card">
                    <!-- A drag button has no default icon or title: give it
                         both. It moves its parent (here, the card) and keeps
                         it inside the parent's own parent (here, the area).
                         Every move ends with a \`change\` event. -->
                    <${handle} icon="fa-solid fa-grip-vertical" title="Move"></${handle}>
                    Drag me
                </div>
            </div>
        `;
    }
}

customElements.define(
    DragButtonEnabledExample.tagName,
    DragButtonEnabledExample
);

export { DragButtonEnabledExample };
