import './click-popup.css';
import type { MapUIShell } from '@/ui/mapShell/map-shell';

interface ClickPopup {
    /** Shows `text` in the popup, next to the given viewport point. */
    show(text: string, clientX: number, clientY: number): void;
}

/**
 * Builds the popup. It is dragged by the grip in its header: `target=".popup"`
 * moves the whole popup, not just the header.
 */
const createPopupElement = (): { popup: HTMLElement; body: HTMLElement } => {
    const popup = document.createElement('div');
    popup.className = 'popup';
    popup.hidden = true;
    popup.innerHTML = `
        <div class="popup__header">
            <strong class="popup__title">Clicked point</strong>
            <drag-button-component
                target=".popup"
                icon="fa-solid fa-grip-vertical"
                title="Move popup"
            ></drag-button-component>
            <button-component
                data-close
                icon="fa-solid fa-xmark"
                title="Close"
            ></button-component>
        </div>
        <div class="popup__body"></div>
    `;
    popup
        .querySelector('[data-close]')!
        .addEventListener('click', () => (popup.hidden = true));

    return { popup, body: popup.querySelector<HTMLElement>('.popup__body')! };
};

/**
 * Adds a popup to the shell's `manual` container, to show where the map was
 * clicked. The same popup is reused: clearing `translate` forgets where the
 * user dragged it to the last time.
 */
const createClickPopup = (shell: MapUIShell): ClickPopup => {
    const { popup, body } = createPopupElement();
    shell.addContent(popup, 'manual');

    return {
        show(text, clientX, clientY) {
            body.textContent = text;

            const container = shell.elems.manual.getBoundingClientRect();

            popup.style.translate = '';
            popup.hidden = false;
            // Keep the popup inside the container even when the click is near an edge.
            popup.style.left = `${Math.max(0, Math.min(clientX - container.left, container.width - popup.offsetWidth))}px`;
            popup.style.top = `${Math.max(0, Math.min(clientY - container.top, container.height - popup.offsetHeight))}px`;
        },
    };
};

export { createClickPopup };
export type { ClickPopup };
