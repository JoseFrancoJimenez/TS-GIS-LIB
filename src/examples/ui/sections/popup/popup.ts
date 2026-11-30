import '../../shared/stage.css';
import './popup.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Popup } from '@/ui/popup';
import { DragButton } from '@/widgets/dragButton';

interface PopupExampleElements extends ElemsRecord {
    area: HTMLElement;
    popup: Popup;
    body: HTMLElement;
}

/**
 * A popup that opens next to the point where the box was clicked. The popup is
 * in the markup, inside the box, with a drag button in its header and its
 * content as a child.
 */
class PopupExample extends WebComponent<PopupExampleElements> {
    static readonly tagName: string = 'popup-example';
    static readonly rootClass: RootClasses = ['ui-example', 'popup-example'];
    static readonly title: string = 'Popup';
    static readonly sourcePath: string = 'src/ui/popup/popup.ts';
    static readonly description: string =
        'Click the box to open the popup next to the pointer. Near an edge it goes to the other side of the pointer and stays inside the box. Drag it by the handle in its header, also inside the box; the next click puts it back next to the pointer.';

    /** `showAt()` keeps the popup inside the box, which is also its parent. */
    afterRender(): void {
        const { area, popup } = this.elems;

        // The box is the area `showAt()` keeps the popup in, and the area the
        // handle can drag it in (it is the popup's parent).
        popup.boundary = area;
        area.addEventListener('click', this.#onAreaClick);
    }

    html(): string {
        const { tagName: popup } = Popup;
        const { tagName: handle } = DragButton;

        return `
            <div class="stage" data-elem="area">
                Click anywhere in this box

                <${popup} label="Clicked point" data-elem="popup">
                    <!-- The popup does not move by itself: the page puts a drag
                         button in its header (\`slot="actions"\`). \`target\` is
                         the popup that holds it, so it is the popup that moves,
                         not the header. -->
                    <${handle} slot="actions" icon="fa-solid fa-grip-vertical" title="Move" target="popup-component"></${handle}>

                    <!-- The content of the popup. -->
                    <div data-elem="body"></div>
                </${popup}>
            </div>
        `;
    }

    /** Opens the popup at the point that was clicked. */
    #onAreaClick = (event: MouseEvent): void => {
        const { popup, body } = this.elems;

        // A click inside the popup is not a new point.
        if (event.target instanceof Node && popup.contains(event.target)) {
            return;
        }

        body.textContent = `x: ${event.clientX}, y: ${event.clientY}`;
        popup.showAt(event.clientX, event.clientY);
    };
}

customElements.define(PopupExample.tagName, PopupExample);

export { PopupExample };
