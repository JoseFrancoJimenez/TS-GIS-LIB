import { Popup } from '@/ui/popup';
import type { MapUIShell } from '@/ui/mapShell/map-shell';

interface ClickPopup {
    /** Shows `text` in the popup, next to the given viewport point. */
    show(text: string, clientX: number, clientY: number): void;
}

/**
 * Adds a popup to the shell's `manual` container, to show where the map was
 * clicked. The same popup is reused: it moves to each new click, and the user
 * can drag it by the handle in its header.
 */
const createClickPopup = (shell: MapUIShell): ClickPopup => {
    const popup = new Popup();
    popup.label = 'Clicked point';
    popup.movable = true;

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
