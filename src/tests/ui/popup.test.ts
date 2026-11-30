// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Popup } from '@/ui/popup/popup';

const create = (attrs: Record<string, string> = {}): Popup => {
    const element = new Popup();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    return document.body.appendChild(element);
};

/**
 * jsdom has no layout: give the popup a size to place. `origin` is where the
 * popup is on the screen with `left` and `top` at 0: the corner of the element
 * it is positioned against.
 */
const sizeOf = (
    popup: Popup,
    width: number,
    height: number,
    origin = { left: 0, top: 0 }
): void => {
    popup.getBoundingClientRect = () =>
        ({ ...origin, width, height }) as unknown as DOMRect;
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('Popup', () => {
    it('holds a panel and passes it label, open and closable', () => {
        const popup = create({ label: 'Point', open: '' });
        const { panel } = popup.elems;

        expect(popup.classList.contains('popup-component')).toBe(true);
        expect(panel.label).toBe('Point');
        expect(panel.open).toBe(true);
        expect(panel.closable).toBe(true);

        popup.label = 'Place';
        popup.closable = false;
        expect(panel.label).toBe('Place');
        expect(panel.closable).toBe(false);
    });

    it('is not a panel for the code that looks for panels', () => {
        const popup = create();

        expect(popup.elems.panel.tagName.toLowerCase()).toBe('panel-component');
        expect(popup.classList.contains('panel-component')).toBe(false);
    });

    it('moves the host children into the panel content', () => {
        const popup = new Popup();
        const child = document.createElement('p');
        popup.append(child);
        document.body.append(popup);

        expect(popup.elems.panel.elems.content.contains(child)).toBe(true);
        expect(popup.querySelectorAll('panel-component')).toHaveLength(1);
    });

    it('replaces and appends content, also before it is connected', () => {
        const popup = new Popup();
        const first = document.createElement('div');
        const second = document.createElement('div');
        const third = document.createElement('div');

        popup.content = first;
        popup.addContent(second);
        document.body.append(popup);
        popup.addContent(third);

        const { content } = popup.elems.panel.elems;
        expect([...content.children]).toEqual([first, second, third]);

        const replacement = document.createElement('div');
        popup.content = replacement;
        expect([...content.children]).toEqual([replacement]);
    });

    describe('clicks', () => {
        it('keeps a click inside the popup from reaching what it is in', () => {
            const box = document.createElement('div');
            const onBoxClick = vi.fn();
            box.addEventListener('click', onBoxClick);
            const popup = new Popup();
            const inside = document.createElement('button');
            popup.append(inside);
            box.append(popup);
            document.body.append(box);

            inside.click();
            popup.click();

            expect(onBoxClick).not.toHaveBeenCalled();
        });

        it('still lets a click on the box itself through, and the popup hear its own', () => {
            const box = document.createElement('div');
            const onBoxClick = vi.fn();
            box.addEventListener('click', onBoxClick);
            const popup = new Popup();
            const inside = document.createElement('button');
            const onInsideClick = vi.fn();
            inside.addEventListener('click', onInsideClick);
            popup.append(inside);
            box.append(popup);
            document.body.append(box);

            box.click();
            inside.click();

            expect(onBoxClick).toHaveBeenCalledTimes(1);
            expect(onInsideClick).toHaveBeenCalledTimes(1);
        });

        it('lets the other events bubble', () => {
            const box = document.createElement('div');
            const onPointerDown = vi.fn();
            box.addEventListener('pointerdown', onPointerDown);
            const popup = new Popup();
            box.append(popup);
            document.body.append(box);

            popup.dispatchEvent(new Event('pointerdown', { bubbles: true }));

            expect(onPointerDown).toHaveBeenCalledTimes(1);
        });
    });

    describe('open state', () => {
        it('opens and closes the panel with the popup', () => {
            const popup = create();
            expect(popup.open).toBe(false);

            popup.open = true;
            expect(popup.elems.panel.open).toBe(true);

            popup.toggle();
            expect(popup.open).toBe(false);
            expect(popup.elems.panel.open).toBe(false);
        });

        it('dispatches openchange from the popup, once per change', () => {
            const popup = create();
            const onChange = vi.fn();
            document.body.addEventListener('openchange', onChange);

            popup.open = true;
            popup.open = true;
            popup.open = false;

            expect(onChange).toHaveBeenCalledTimes(2);
            expect(onChange.mock.calls[0][0].target).toBe(popup);
            expect(onChange.mock.calls[0][0].detail).toEqual({ open: true });
            expect(onChange.mock.calls[1][0].detail).toEqual({ open: false });
        });

        it('follows the panel when the user closes it', () => {
            const popup = create({ open: '' });
            const onChange = vi.fn();
            document.body.addEventListener('openchange', onChange);

            popup.elems.panel.elems.close.click();

            expect(popup.open).toBe(false);
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange.mock.calls[0][0].target).toBe(popup);
        });

        it('does not announce the open attribute it starts with twice', () => {
            const onChange = vi.fn();
            document.body.addEventListener('openchange', onChange);

            create({ open: '' });

            const targets = onChange.mock.calls.map(
                ([event]) => (event.target as HTMLElement).localName
            );
            expect(targets.every((name) => name === 'popup-component')).toBe(
                true
            );
        });
    });

    describe('header actions', () => {
        const button = (): HTMLElement => document.createElement('button');

        it('has nothing in the header but the close button', () => {
            const popup = create();

            expect(popup.elems.panel.elems.actions.children).toHaveLength(0);
        });

        it('puts what addContent gets for the actions slot in the header, before the close button', () => {
            const popup = create();
            const handle = button();

            popup.addContent(handle, 'actions');

            const { actions, close } = popup.elems.panel.elems;
            expect(handle.parentElement).toBe(actions);
            expect(
                actions.compareDocumentPosition(close) &
                    Node.DOCUMENT_POSITION_FOLLOWING
            ).toBeTruthy();
        });

        it('puts what addContent gets for the actions slot in the header before it renders too', () => {
            const popup = new Popup();
            const handle = button();

            popup.addContent(handle, 'actions');
            document.body.append(popup);

            expect(handle.parentElement).toBe(popup.elems.panel.elems.actions);
        });

        it('still puts what addContent gets with no slot in the content', () => {
            const popup = create();
            const text = button();

            popup.addContent(text);

            expect(text.parentElement).toBe(popup.elems.panel.elems.content);
        });

        it('puts a child of the markup that asks for the actions slot in the header', () => {
            const popup = new Popup();
            const handle = button();
            handle.setAttribute('slot', 'actions');
            const text = button();
            popup.append(handle, text);

            document.body.append(popup);

            const { actions, content } = popup.elems.panel.elems;
            expect(handle.parentElement).toBe(actions);
            expect(text.parentElement).toBe(content);
        });

        it('forgets where the popup was dragged to when showAt puts it back', () => {
            const popup = create();
            sizeOf(popup, 200, 100);
            popup.showAt(100, 100);
            popup.style.translate = '30px 40px';

            popup.showAt(300, 200);

            expect(popup.style.translate).toBe('');
        });
    });

    describe('showAt', () => {
        it('opens the popup below and to the right of the point', () => {
            const popup = create();
            sizeOf(popup, 200, 100);

            popup.showAt(300, 200);

            expect(popup.open).toBe(true);
            expect(popup.style.left).toBe('300px');
            expect(popup.style.top).toBe('200px');
        });

        it('counts left and top from the element it is positioned against, not from the screen', () => {
            const popup = create();
            // That element starts at (100, 50) on the screen.
            sizeOf(popup, 200, 100, { left: 100, top: 50 });

            popup.showAt(300, 200);

            expect(popup.style.left).toBe('200px');
            expect(popup.style.top).toBe('150px');
        });

        it('stays inside its boundary when it is positioned against another element', () => {
            const popup = create();
            sizeOf(popup, 200, 100, { left: 100, top: 50 });
            const boundary = document.createElement('div');
            boundary.getBoundingClientRect = () =>
                ({
                    left: 100,
                    top: 50,
                    right: 500,
                    bottom: 350,
                }) as unknown as DOMRect;
            popup.boundary = boundary;

            // On the screen the popup goes to (108, 58), 8px inside the boundary.
            popup.showAt(90, 40);

            expect(popup.style.left).toBe('8px');
            expect(popup.style.top).toBe('8px');
        });

        it('goes to the other side of the point where there is no room', () => {
            const popup = create();
            sizeOf(popup, 200, 100);
            const { innerWidth, innerHeight } = window;

            popup.showAt(innerWidth - 50, innerHeight - 30);

            // The point, minus the size and the 8px of padding.
            expect(popup.style.left).toBe(`${innerWidth - 50 - 200 - 8}px`);
            expect(popup.style.top).toBe(`${innerHeight - 30 - 100 - 8}px`);
        });

        it('keeps 8px from the edges of the viewport', () => {
            const popup = create();
            sizeOf(popup, 200, 100);

            popup.showAt(-40, 2);

            expect(popup.style.left).toBe('8px');
            expect(popup.style.top).toBe('8px');
        });

        describe('with a boundary', () => {
            /** A boundary element whose box is `left, top, right, bottom`. */
            const boundaryAt = (
                left: number,
                top: number,
                right: number,
                bottom: number
            ): HTMLElement => {
                const element = document.createElement('div');
                element.getBoundingClientRect = () =>
                    ({ left, top, right, bottom }) as unknown as DOMRect;
                return element;
            };

            it('goes to the other side of the point at the edge of the boundary, not of the window', () => {
                const popup = create();
                sizeOf(popup, 200, 100);
                popup.boundary = boundaryAt(100, 50, 500, 350);

                // Plenty of room in the window, none left in the boundary.
                popup.showAt(450, 300);

                expect(popup.style.left).toBe(`${450 - 200 - 8}px`);
                expect(popup.style.top).toBe(`${300 - 100 - 8}px`);
            });

            it('keeps 8px from the edges of the boundary', () => {
                const popup = create();
                sizeOf(popup, 200, 100);
                popup.boundary = boundaryAt(100, 50, 500, 350);

                popup.showAt(90, 40);

                expect(popup.style.left).toBe('108px');
                expect(popup.style.top).toBe('58px');
            });

            it('uses the viewport again when the boundary is removed', () => {
                const popup = create();
                sizeOf(popup, 200, 100);
                popup.boundary = boundaryAt(100, 50, 500, 350);
                popup.boundary = null;

                popup.showAt(450, 300);

                expect(popup.style.left).toBe('450px');
                expect(popup.style.top).toBe('300px');
            });
        });

        it('keeps the top-left corner visible when it does not fit', () => {
            const popup = create();
            sizeOf(popup, window.innerWidth + 500, window.innerHeight + 500);

            popup.showAt(100, 100);

            expect(popup.style.left).toBe('8px');
            expect(popup.style.top).toBe('8px');
        });
    });
});
