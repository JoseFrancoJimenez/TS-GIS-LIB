// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeDraggable } from '@/utils/draggable';

const rect = (left: number, top: number, width: number, height: number) =>
    ({
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
    }) as DOMRect;

const pointer = (type: string, init: PointerEventInit = {}): PointerEvent =>
    new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerId: 1,
        ...init,
    });

/** A 100×50 box at (200, 100) inside a 1000×800 viewport, with a handle inside. */
const setup = () => {
    const el = document.createElement('div');
    const handle = document.createElement('div');
    el.append(handle);
    document.body.append(el);

    el.getBoundingClientRect = () => rect(200, 100, 100, 50);
    return { el, handle };
};

/** Presses at (210, 110), the way most tests start a drag. */
const press = (handle: HTMLElement) =>
    handle.dispatchEvent(
        pointer('pointerdown', { clientX: 210, clientY: 110 })
    );

const moveTo = (clientX: number, clientY: number) =>
    window.dispatchEvent(pointer('pointermove', { clientX, clientY }));

beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        callback(0);
        return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 800);
});

afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
});

describe('makeDraggable', () => {
    it('marks the element on pointerdown and leaves it in the layout', () => {
        const { el, handle } = setup();
        const onStart = vi.fn();
        makeDraggable(el, { handle, onStart });

        press(handle);

        expect(el.style.position).toBe('');
        expect(el.classList.contains('dragging')).toBe(true);
        expect(onStart).toHaveBeenCalledTimes(1);
    });

    it('moves with the pointer and keeps the offset when released', () => {
        const { el, handle } = setup();
        const onMove = vi.fn();
        const onEnd = vi.fn();
        makeDraggable(el, { handle, onMove, onEnd });

        press(handle);
        moveTo(260, 140);

        expect(el.style.translate).toBe('50px 30px');
        expect(onMove).toHaveBeenCalledWith({ left: 250, top: 130 });

        window.dispatchEvent(pointer('pointerup'));

        expect(el.style.translate).toBe('50px 30px');
        expect(el.classList.contains('dragging')).toBe(false);
        expect(onEnd).toHaveBeenCalledWith({ left: 250, top: 130 });
    });

    it('uses the element itself as the handle by default', () => {
        const { el } = setup();
        makeDraggable(el);

        el.dispatchEvent(pointer('pointerdown'));

        expect(el.classList.contains('dragging')).toBe(true);
    });

    it('keeps the element inside the viewport', () => {
        const { el, handle } = setup();
        makeDraggable(el, { handle });

        press(handle);
        moveTo(5000, -5000);
        window.dispatchEvent(pointer('pointerup'));

        expect(el.style.translate).toBe('700px -100px'); // to (900, 0)
    });

    it('keeps the element inside the boundary', () => {
        const { el, handle } = setup();
        const boundary = document.createElement('div');
        boundary.getBoundingClientRect = () => rect(100, 50, 400, 300);
        document.body.append(boundary);
        makeDraggable(el, { handle, boundary });

        press(handle);
        moveTo(5000, 5000);
        window.dispatchEvent(pointer('pointerup'));

        expect(el.style.translate).toBe('200px 200px'); // to (400, 300)
    });

    it('does not start from controls inside the handle or other mouse buttons', () => {
        const { el, handle } = setup();
        const button = document.createElement('button');
        handle.append(button);
        makeDraggable(el, { handle });

        button.dispatchEvent(pointer('pointerdown'));
        expect(el.classList.contains('dragging')).toBe(false);

        handle.dispatchEvent(pointer('pointerdown', { button: 2 }));
        expect(el.classList.contains('dragging')).toBe(false);
    });

    it('starts from a handle that is itself a button', () => {
        const { el } = setup();
        const button = document.createElement('button');
        const icon = document.createElement('span');
        button.append(icon);
        el.append(button);
        makeDraggable(el, { handle: button });

        icon.dispatchEvent(pointer('pointerdown'));

        expect(el.classList.contains('dragging')).toBe(true);
    });

    it('focuses a handle that can take focus, as a plain press would', () => {
        const { el } = setup();
        const button = document.createElement('button');
        el.append(button);
        makeDraggable(el, { handle: button });

        button.dispatchEvent(pointer('pointerdown'));

        expect(document.activeElement).toBe(button);
    });

    it('does not fail on a handle that cannot take focus', () => {
        const { el, handle } = setup();
        makeDraggable(el, { handle });

        expect(() => press(handle)).not.toThrow();
        expect(document.activeElement).toBe(document.body);
    });

    it('ignores pointer moves when no drag started', () => {
        const { el, handle } = setup();
        makeDraggable(el, { handle });

        moveTo(300, 300);

        expect(el.style.translate).toBe('');
    });

    it('stops touch gestures from scrolling instead of dragging', () => {
        const { el, handle } = setup();
        const draggable = makeDraggable(el, { handle });

        expect(handle.style.touchAction).toBe('none');

        draggable.destroy();
        expect(handle.style.touchAction).toBe('');
    });

    it('swallows the click that follows a real drag, but not a plain click', () => {
        const { el, handle } = setup();
        const onClick = vi.fn();
        handle.addEventListener('click', onClick);
        makeDraggable(el, { handle });

        press(handle);
        moveTo(300, 300);
        window.dispatchEvent(pointer('pointerup'));
        handle.click();
        expect(onClick).not.toHaveBeenCalled();

        press(handle);
        window.dispatchEvent(pointer('pointerup'));
        handle.click();
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    describe('moveBy', () => {
        it('moves the element and returns its position', () => {
            const { el, handle } = setup();
            const draggable = makeDraggable(el, { handle });

            expect(draggable.moveBy(10, -20)).toEqual({ left: 210, top: 80 });
            expect(el.style.translate).toBe('10px -20px');
        });

        it('stays inside the viewport', () => {
            const { el, handle } = setup();
            const draggable = makeDraggable(el, { handle });

            expect(draggable.moveBy(5000, -5000)).toEqual({
                left: 900,
                top: 0,
            });
        });

        it('does nothing during a drag', () => {
            const { el, handle } = setup();
            const draggable = makeDraggable(el, { handle });

            press(handle);

            expect(draggable.moveBy(10, 10)).toBeNull();
        });
    });

    describe('offset', () => {
        /** The mocked box follows `translate`, like a real element. */
        const followTranslate = (el: HTMLElement) => {
            el.getBoundingClientRect = () => {
                const [x, y] = el.style.translate
                    .split(' ')
                    .map((value) => parseFloat(value) || 0);
                return rect(200 + (x ?? 0), 100 + (y ?? 0), 100, 50);
            };
        };

        it('is kept when makeDraggable is called again on the element', () => {
            const { el, handle } = setup();
            followTranslate(el);

            const first = makeDraggable(el, { handle });
            first.moveBy(50, 0);
            first.destroy();

            const second = makeDraggable(el, { handle });
            second.moveBy(10, 0);
            expect(el.style.translate).toBe('60px');

            press(handle);
            moveTo(220, 130);
            window.dispatchEvent(pointer('pointerup'));
            // Pressed at (210, 110) and moved by (+10, +20) from there.
            expect(el.style.translate).toBe('70px 20px');
        });

        it('is shared by two draggables on the same element', () => {
            const { el, handle } = setup();
            followTranslate(el);

            const first = makeDraggable(el, { handle });
            const second = makeDraggable(el, { handle });
            first.moveBy(20, 0);
            second.moveBy(20, 0);

            expect(el.style.translate).toBe('40px');
        });
    });

    describe('resize', () => {
        let resize: () => void;

        beforeEach(() => {
            vi.stubGlobal(
                'ResizeObserver',
                class {
                    constructor(callback: () => void) {
                        resize = callback;
                    }
                    observe() {}
                    disconnect() {}
                }
            );
        });

        /** A 100×50 box at (200, 100) that follows its translate, in a boundary that can shrink. */
        const setupShrinkable = () => {
            const { el, handle } = setup();
            const boundary = document.createElement('div');
            let width = 600;
            boundary.getBoundingClientRect = () => rect(0, 0, width, 400);
            el.getBoundingClientRect = () => {
                const [x, y] = el.style.translate
                    .split(' ')
                    .map((value) => parseFloat(value) || 0);
                return rect(200 + (x ?? 0), 100 + (y ?? 0), 100, 50);
            };
            document.body.append(boundary);
            return {
                el,
                handle,
                boundary,
                shrinkTo: (value: number) => (width = value),
            };
        };

        it('brings a moved element back inside a shrunk boundary', () => {
            const { el, handle, boundary, shrinkTo } = setupShrinkable();
            makeDraggable(el, { handle, boundary }).moveBy(300, 0); // to the right edge
            expect(el.style.translate).toBe('300px');

            shrinkTo(400);
            resize();

            expect(el.style.translate).toBe('100px'); // right edge at 400
        });

        it('leaves an element that was never moved where its layout put it', () => {
            const { el, handle, boundary, shrinkTo } = setupShrinkable();
            makeDraggable(el, { handle, boundary });

            shrinkTo(250); // the element now sticks out, but it was not moved
            resize();

            expect(el.style.translate).toBe('');
        });

        it('stops watching once destroyed', () => {
            const { el, handle, boundary, shrinkTo } = setupShrinkable();
            const draggable = makeDraggable(el, { handle, boundary });
            draggable.moveBy(300, 0);
            draggable.destroy();

            shrinkTo(400);
            window.dispatchEvent(new Event('resize'));

            expect(el.style.translate).toBe('300px');
        });
    });

    it('is put back by clearing translate', () => {
        const { el, handle } = setup();
        el.getBoundingClientRect = () => {
            const [x, y] = el.style.translate
                .split(' ')
                .map((value) => parseFloat(value) || 0);
            return rect(200 + (x ?? 0), 100 + (y ?? 0), 100, 50);
        };
        const draggable = makeDraggable(el, { handle });
        draggable.moveBy(40, 0);

        el.style.translate = '';

        expect(draggable.moveBy(10, 0)).toEqual({ left: 210, top: 100 });
        expect(el.style.translate).toBe('10px');
    });

    describe('destroy', () => {
        it('stops listening and ends a drag in progress', () => {
            const { el, handle } = setup();
            const onEnd = vi.fn();
            const draggable = makeDraggable(el, { handle, onEnd });

            press(handle);
            draggable.destroy();

            expect(onEnd).toHaveBeenCalledTimes(1);
            expect(el.classList.contains('dragging')).toBe(false);

            handle.dispatchEvent(pointer('pointerdown'));
            expect(el.classList.contains('dragging')).toBe(false);
        });
    });
});
