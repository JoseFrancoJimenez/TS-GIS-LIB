import '../../shared/layout.css';
import './drag-button.css';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { DragButton } from '@/widgets/dragButton';

/**
 * Drag buttons, each in a card that it moves inside a dashed area. The second
 * one is disabled.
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
    static readonly description: string =
        'Drag the button to move its card inside the dashed area, or focus it and use the arrow keys (Shift for bigger steps). The second one is disabled.';

    html(): string {
        const { tagName: handle } = DragButton;

        return `
            <div class="row row-start">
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

                <div class="drag-area">
                    <div class="card">
                        <!-- Disabled: it does not move anything. -->
                        <${handle} icon="fa-solid fa-grip-vertical" title="Move (disabled)" disabled></${handle}>
                        Disabled
                    </div>
                </div>
            </div>
        `;
    }
}

customElements.define(DragButtonExample.tagName, DragButtonExample);

export { DragButtonExample };
