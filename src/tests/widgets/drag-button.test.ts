// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Popup } from '@/ui/popup';
import { DragButton } from '@/widgets/dragButton';

const box = (left: number, top: number, width: number, height: number) =>
    ({
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
    }) as DOMRect;

/** Gives an element a fixed box, shifted by its `translate` like a real one. */
const place = (
    el: HTMLElement,
    left: number,
    top: number,
    width: number,
    height: number
): void => {
    el.getBoundingClientRect = () => {
        const [x, y] = el.style.translate
            .split(' ')
            .map((value) => parseFloat(value) || 0);
        return box(left + (x ?? 0), top + (y ?? 0), width, height);
    };
};

/**
 * A 100×50 panel at (200, 100) holding a drag button, inside a 1000×800
 * container: the area the panel can be moved in.
 */
const setup = (attrs: Record<string, string> = {}) => {
    const container = document.createElement('div');
    place(container, 0, 0, 1000, 800);
    const panel = document.createElement('div');
    place(panel, 200, 100, 100, 50);

    const button = new DragButton();
    for (const [name, value] of Object.entries(attrs)) {
        button.setAttribute(name, value);
    }
    panel.append(button);
    container.append(panel);
    document.body.append(container);
    return { container, panel, button };
};

const press = (element: HTMLElement) =>
    element.dispatchEvent(
        new PointerEvent('pointerdown', {
            bubbles: true,
            cancelable: true,
            button: 0,
            pointerId: 1,
            clientX: 210,
            clientY: 110,
        })
    );

const key = (button: DragButton, init: KeyboardEventInit) =>
    button.elems.control.dispatchEvent(
        new KeyboardEvent('keydown', {
            bubbles: true,
            cancelable: true,
            ...init,
        })
    );

beforeEach(() => {
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 800);
});

afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('DragButton', () => {
    it('has only the icon and title it is given', () => {
        const bare = setup().button;
        expect(bare.elems.icon.querySelector('i')).toBeNull();
        expect(bare.title).toBe('');

        const grip = setup({
            icon: 'fa-solid fa-grip-vertical',
            title: 'Move layers',
        }).button;
        expect(grip.elems.icon.querySelector('i')?.className).toBe(
            'fa-solid fa-grip-vertical'
        );
        expect(grip.elems.control.getAttribute('aria-label')).toBe(
            'Move layers'
        );
    });

    it('moves its parent when pressed', () => {
        const { panel, button } = setup({ text: 'Move' });

        press(button.elems.control);

        expect(panel.classList.contains('dragging')).toBe(true);
    });

    it('moves the closest ancestor matching target', () => {
        const outer = document.createElement('div');
        outer.className = 'window';
        place(outer, 0, 0, 300, 200);
        const inner = document.createElement('div');
        const button = new DragButton();
        button.setAttribute('target', '.window');
        inner.append(button);
        outer.append(inner);
        document.body.append(outer);

        press(button.elems.control);

        expect(outer.classList.contains('dragging')).toBe(true);
        expect(inner.classList.contains('dragging')).toBe(false);
    });

    it('follows a change of target once it is on the page', () => {
        const outer = document.createElement('div');
        outer.className = 'window';
        place(outer, 0, 0, 300, 200);
        const inner = document.createElement('div');
        const button = new DragButton();
        inner.append(button);
        outer.append(inner);
        document.body.append(outer);

        button.target = '.window';
        press(button.elems.control);

        expect(outer.classList.contains('dragging')).toBe(true);
        expect(inner.classList.contains('dragging')).toBe(false);
    });

    it('moves the target with the arrow keys, more with Shift', () => {
        const { panel, button } = setup();

        key(button, { key: 'ArrowRight' });
        expect(panel.style.translate).toBe('10px');

        key(button, { key: 'ArrowUp', shiftKey: true });
        expect(panel.style.translate).toBe('10px -50px');
    });

    it('keeps the target inside its own parent', () => {
        const { container, button } = setup();
        const panel = button.parentElement as HTMLElement;
        place(container, 150, 90, 200, 100);

        // Far past the container's right and bottom edges: the panel is 100×50.
        for (let i = 0; i < 30; i++) {
            key(button, { key: 'ArrowRight', shiftKey: true });
            key(button, { key: 'ArrowDown', shiftKey: true });
        }
        expect(panel.style.translate).toBe('50px 40px'); // to (250, 140)

        // Far past the left and top edges.
        for (let i = 0; i < 30; i++) {
            key(button, { key: 'ArrowLeft', shiftKey: true });
            key(button, { key: 'ArrowUp', shiftKey: true });
        }
        expect(panel.style.translate).toBe('-50px -10px'); // to (150, 90)
    });

    it('ignores other keys and shortcuts', () => {
        const { panel, button } = setup();

        key(button, { key: 'a' });
        key(button, { key: 'ArrowLeft', ctrlKey: true });

        expect(panel.style.translate).toBe('');
    });

    it('emits a bubbling change with the new position', () => {
        const { button } = setup();
        const onChange = vi.fn();
        document.body.addEventListener('change', onChange);

        key(button, { key: 'ArrowDown' });

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange.mock.calls[0][0].detail).toEqual({
            left: 200,
            top: 110,
        });
    });

    it('moves nothing when disabled, and again once enabled', () => {
        const { panel, button } = setup({ disabled: '' });

        press(button.elems.control);
        expect(panel.classList.contains('dragging')).toBe(false);

        button.disabled = false;
        press(button.elems.control);
        expect(panel.classList.contains('dragging')).toBe(true);
    });

    it('warns when no ancestor matches target', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        setup({ target: '.missing' });

        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('.missing');
    });

    describe('in the header of a popup', () => {
        /**
         * A 100×50 popup at (200, 100) in a 1000×800 container, with a drag
         * button in its header that targets the popup.
         */
        const inPopup = () => {
            const container = document.createElement('div');
            place(container, 0, 0, 1000, 800);
            const popup = new Popup();
            place(popup, 200, 100, 100, 50);
            const handle = new DragButton();
            handle.target = 'popup-component';
            popup.addContent(handle, 'actions');
            container.append(popup);
            document.body.append(container);
            return { popup, handle };
        };

        it('moves the popup with the arrow keys, not the header it is in', () => {
            const { popup, handle } = inPopup();

            key(handle, { key: 'ArrowRight' });

            expect(popup.style.translate).toBe('10px');
            expect(popup.elems.panel.elems.actions.style.translate).toBe('');
        });

        it('moves the popup when pressed', () => {
            const { popup, handle } = inPopup();

            press(handle.elems.control);

            expect(popup.classList.contains('dragging')).toBe(true);
        });
    });
});
