import { clamp } from './core';
import type {
    Bounds,
    Drag,
    Draggable,
    DraggableOptions,
    Position,
} from './draggable.types';

/** Elements inside the handle that keep their own pointer behavior. */
const INTERACTIVE = 'button, a, input, textarea, select, [role="button"]';

/** Pointer distance (px) from which a press counts as a drag, not a click. */
const CLICK_THRESHOLD = 3;

/**
 * How far an element has been moved, read from its `translate` (in px) so that
 * moves made by other `makeDraggable` calls on it are kept.
 *
 * @param el - The element.
 * @returns The offset: `[x, y]`, 0 for what is not set.
 */
const readOffset = (el: HTMLElement): [number, number] => {
    const [x, y] = el.style.translate
        .split(' ')
        .map((value) => parseFloat(value) || 0);
    return [x ?? 0, y ?? 0];
};

/**
 * Moves an element by setting its `translate`.
 *
 * @param el - The element.
 * @param x - The horizontal offset, in px.
 * @param y - The vertical offset, in px.
 */
const setOffset = (el: HTMLElement, x: number, y: number): void => {
    el.style.translate = `${x}px ${y}px`;
};

/**
 * The area an element is kept in.
 *
 * @param boundary - The element that bounds it, or `null` for the viewport.
 * @returns The box of the boundary, or the viewport's.
 */
const boundsOf = (boundary: HTMLElement | null): Bounds =>
    boundary?.getBoundingClientRect() ?? {
        left: 0,
        top: 0,
        right: window.innerWidth,
        bottom: window.innerHeight,
    };

/**
 * The closest place to a point where a box fits inside an area.
 *
 * @param bounds - The area.
 * @param left - The wanted left edge of the box.
 * @param top - The wanted top edge of the box.
 * @param width - The width of the box.
 * @param height - The height of the box.
 * @returns The left and top of the box, as near to the wanted ones as the area lets it.
 */
const clampPosition = (
    bounds: Bounds,
    left: number,
    top: number,
    width: number,
    height: number
): Position => ({
    left: clamp(left, bounds.left, Math.max(bounds.left, bounds.right - width)),
    top: clamp(top, bounds.top, Math.max(bounds.top, bounds.bottom - height)),
});

/**
 * Captures or releases a pointer. Pointer capture throws for pointers the
 * browser does not know, e.g. synthetic events: that is ignored.
 *
 * @param handle - The element that holds the pointer.
 * @param pointerId - The pointer.
 * @param capture - `true` to capture it, `false` to release it.
 */
const tryCapture = (
    handle: HTMLElement,
    pointerId: number,
    capture: boolean
): void => {
    try {
        if (capture) handle.setPointerCapture(pointerId);
        else handle.releasePointerCapture(pointerId);
    } catch {
        // Nothing to do: dragging works through the window listeners anyway.
    }
};

/**
 * Swallows the click the browser sends right after a drag ends.
 *
 * @param handle - The element the click goes to.
 */
const suppressNextClick = (handle: HTMLElement): void => {
    const stop = (event: Event): void => {
        event.stopPropagation();
        event.preventDefault();
    };
    handle.addEventListener('click', stop, { capture: true, once: true });
    // If no click came (the pointer was released elsewhere), do not catch a later one.
    setTimeout(() => handle.removeEventListener('click', stop, true), 0);
};

/**
 * Whether the press is on a control inside the handle (not the handle itself):
 * those keep their own behavior.
 *
 * @param event - The press.
 * @param handle - The element that starts the drag.
 * @returns `true` if the press is on such a control.
 */
const pressedInnerControl = (
    event: PointerEvent,
    handle: HTMLElement
): boolean => {
    const control = (event.target as Element | null)?.closest(INTERACTIVE);
    return Boolean(control && control !== handle && handle.contains(control));
};

/**
 * The state of a drag that has just started. Everything is measured once, here,
 * so moving does not cause reflows.
 *
 * @param event - The press that starts it.
 * @param rect - The box of the element when the drag starts.
 * @param offset - The offset the element already had: `[x, y]`.
 * @param bounds - The area the element is kept in.
 * @returns The state of the drag.
 */
const startDrag = (
    event: PointerEvent,
    rect: DOMRect,
    [baseX, baseY]: [number, number],
    bounds: Bounds
): Drag => ({
    pointerId: event.pointerId,
    bounds,
    baseX,
    baseY,
    originX: event.clientX,
    originY: event.clientY,
    startLeft: rect.left,
    startTop: rect.top,
    width: rect.width,
    height: rect.height,
    grabX: event.clientX - rect.left,
    grabY: event.clientY - rect.top,
    pointerX: event.clientX,
    pointerY: event.clientY,
    deltaX: 0,
    deltaY: 0,
    moved: false,
    frame: null,
});

/** What `makeDraggable` returns: the listeners of one element and its drag. */
class ElementDragger implements Draggable {
    /** The element that moves. */
    readonly #el: HTMLElement;

    /** The element the pointer presses to move it. */
    readonly #handle: HTMLElement;

    /** The element it is kept inside, or `null` for the viewport. */
    readonly #boundary: HTMLElement | null;

    /** The class the element has while it is dragged. */
    readonly #className: string;

    /** What the page asked for. */
    readonly #options: DraggableOptions;

    /** The `touch-action` of the handle, given back on `destroy()`. */
    readonly #previousTouchAction: string;

    /** Watches the element and the boundary for a change of size. */
    readonly #resizeObserver: ResizeObserver | null;

    /** The drag in progress, or `null`. */
    #drag: Drag | null = null;

    /**
     * @param el - The element to move.
     * @param options - What the page asked for.
     */
    constructor(el: HTMLElement, options: DraggableOptions) {
        this.#el = el;
        this.#options = options;
        this.#handle = options.handle ?? el;
        this.#boundary = options.boundary ?? null;
        this.#className = options.className ?? 'dragging';
        this.#previousTouchAction = this.#handle.style.touchAction;

        // Without this the browser takes touch gestures for scrolling and cancels the drag.
        this.#handle.style.touchAction = 'none';
        this.#handle.addEventListener('pointerdown', this.#onPointerDown);

        this.#resizeObserver =
            typeof ResizeObserver === 'undefined'
                ? null
                : new ResizeObserver(this.#fit);
        this.#resizeObserver?.observe(el);
        if (this.#boundary) this.#resizeObserver?.observe(this.#boundary);
        window.addEventListener('resize', this.#fit);
    }

    /**
     * Moves the element by a distance, inside the boundary.
     *
     * @param deltaX - How far to the right (negative: to the left), in px.
     * @param deltaY - How far down (negative: up), in px.
     * @returns Where the element is now, or `null` while a drag is in progress.
     */
    moveBy(deltaX: number, deltaY: number): Position | null {
        return this.#drag ? null : this.#shift(deltaX, deltaY);
    }

    /** Stops listening, ends a drag in progress and leaves the element where it is. */
    destroy(): void {
        this.#handle.removeEventListener('pointerdown', this.#onPointerDown);
        this.#handle.style.touchAction = this.#previousTouchAction;
        this.#resizeObserver?.disconnect();
        window.removeEventListener('resize', this.#fit);
        this.#endDrag();
    }

    /**
     * A press with the main button on the handle starts a drag, unless it is on
     * a control inside the handle.
     *
     * @param event - The press.
     */
    #onPointerDown = (event: PointerEvent): void => {
        if (this.#drag || event.button !== 0) return;
        if (pressedInnerControl(event, this.#handle)) return;

        // Cancelling pointerdown also cancels the focus a press would give, so
        // give it back (does nothing on a handle that cannot take focus).
        event.preventDefault();
        this.#handle.focus({ preventScroll: true });

        this.#drag = startDrag(
            event,
            this.#el.getBoundingClientRect(),
            readOffset(this.#el),
            boundsOf(this.#boundary)
        );

        this.#el.style.willChange = 'translate';
        this.#el.classList.add(this.#className);
        this.#options.onStart?.(event);

        tryCapture(this.#handle, event.pointerId, true);
        window.addEventListener('pointermove', this.#onMove, {
            passive: false,
        });
        window.addEventListener('pointerup', this.#endDrag);
        window.addEventListener('pointercancel', this.#endDrag);
    };

    /**
     * The pointer moved: the element follows it, once per animation frame.
     *
     * @param event - The move.
     */
    #onMove = (event: PointerEvent): void => {
        const drag = this.#drag;
        if (!drag) return;

        event.preventDefault();
        drag.pointerX = event.clientX;
        drag.pointerY = event.clientY;
        drag.moved ||=
            Math.hypot(
                drag.pointerX - drag.originX,
                drag.pointerY - drag.originY
            ) > CLICK_THRESHOLD;

        if (drag.frame !== null) return;
        drag.frame = requestAnimationFrame(() => {
            drag.frame = null;
            this.#applyMove(drag);
        });
    };

    /**
     * Puts the element where the pointer is, inside the boundary.
     *
     * @param drag - The drag in progress.
     */
    #applyMove(drag: Drag): void {
        const position = clampPosition(
            drag.bounds,
            drag.pointerX - drag.grabX,
            drag.pointerY - drag.grabY,
            drag.width,
            drag.height
        );

        drag.deltaX = Math.round(position.left - drag.startLeft);
        drag.deltaY = Math.round(position.top - drag.startTop);
        setOffset(this.#el, drag.baseX + drag.deltaX, drag.baseY + drag.deltaY);

        this.#options.onMove?.(position);
    }

    /** The drag ends (the pointer was released or cancelled): it stops listening and says where the element is. */
    #endDrag = (): void => {
        const drag = this.#drag;
        if (!drag) return;
        this.#drag = null;

        tryCapture(this.#handle, drag.pointerId, false);
        window.removeEventListener('pointermove', this.#onMove);
        window.removeEventListener('pointerup', this.#endDrag);
        window.removeEventListener('pointercancel', this.#endDrag);
        if (drag.frame !== null) cancelAnimationFrame(drag.frame);

        this.#el.style.willChange = '';
        this.#el.classList.remove(this.#className);

        if (drag.moved) suppressNextClick(this.#handle);
        this.#options.onEnd?.({
            left: Math.round(drag.startLeft + drag.deltaX),
            top: Math.round(drag.startTop + drag.deltaY),
        });
    };

    /**
     * Moves the element by a distance, inside the boundary. Skips the write when nothing changes.
     *
     * @param deltaX - How far to the right (negative: to the left), in px.
     * @param deltaY - How far down (negative: up), in px.
     * @returns Where the element is now.
     */
    #shift(deltaX: number, deltaY: number): Position {
        const rect = this.#el.getBoundingClientRect();
        const position = clampPosition(
            boundsOf(this.#boundary),
            rect.left + deltaX,
            rect.top + deltaY,
            rect.width,
            rect.height
        );
        const movedX = Math.round(position.left - rect.left);
        const movedY = Math.round(position.top - rect.top);
        if (movedX || movedY) {
            const [x, y] = readOffset(this.#el);
            setOffset(this.#el, x + movedX, y + movedY);
        }

        return {
            left: Math.round(position.left),
            top: Math.round(position.top),
        };
    }

    /**
     * Brings a moved element back inside the boundary after the boundary or the
     * element changed size. An element that was never moved is left where its
     * layout put it.
     */
    #fit = (): void => {
        const [x, y] = readOffset(this.#el);
        if (this.#drag || (!x && !y)) return;
        this.#shift(0, 0);
    };
}

/**
 * Makes an element draggable.
 *
 * The element moves with the CSS `translate` property, so it stays in the
 * layout (its parent keeps its size, and it scrolls with the page) and the
 * motion is GPU-accelerated. While dragging, `translate` is updated once per
 * animation frame; the offset persists after the pointer is released. The
 * offset lives in the element's `translate` (in px), so it survives calling
 * `makeDraggable` again on the same element.
 *
 * An element larger than its boundary sticks to the boundary's top-left corner.
 * A moved element is brought back inside when the window, the boundary or the
 * element itself is resized.
 *
 * To put the element back where its layout places it, clear its `translate`
 * (`el.style.translate = ''`): that is the whole offset.
 *
 * @param el - The element to move.
 * @param options - The handle that moves it, the boundary and the callbacks.
 * @returns What moves it by code and stops it.
 */
const makeDraggable = (
    el: HTMLElement,
    options: DraggableOptions = {}
): Draggable => new ElementDragger(el, options);

export { makeDraggable };
