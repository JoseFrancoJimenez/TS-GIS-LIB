import { Popup } from '@/ui/popup';
import type { MapUIShell } from '@/ui/mapShell/map-shell';
import { DragButton } from '@/widgets/dragButton';

interface ClickPopup {
    /** Shows `text` in the popup, next to the given viewport point. */
    show(text: string, clientX: number, clientY: number): void;
}

/**
 * Adds a popup to the shell's `manual` container, to show where the map was
 * clicked. The same popup is reused: it moves to each new click, and the user
 * can drag it by the handle in its header. It lives in the map: it stays inside
 * it, whatever the size of the window, and it moves with it when the page
 * scrolls.
 */
const createClickPopup = (shell: MapUIShell): ClickPopup => {
    const popup = new Popup().configure({
        label: 'Clicked point',
        // The map is smaller than the window: stay inside it, not the window.
        boundary: shell,
    });

    // The handle in the header: it moves the popup that holds it.
    const handle = new DragButton().configure({
        icon: 'fa-solid fa-grip-vertical',
        title: 'Move',
        target: 'popup-component',
    });
    popup.addContent(handle, 'actions');

    const body = document.createElement('div');
    popup.content = body;
    shell.addContent(popup, 'manual');

    return {
        show(text, clientX, clientY) {
            body.textContent = text;
            popup.showAt(clientX, clientY);
        },
    };
};

export { createClickPopup };
export type { ClickPopup };
