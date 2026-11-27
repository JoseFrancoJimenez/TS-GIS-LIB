/** Elements inside the handle that keep their own pointer behavior. */
const INTERACTIVE = 'button, a, input, textarea, select, [role="button"]';

/** Pointer distance (px) from which a press counts as a drag, not a click. */
const CLICK_THRESHOLD = 3;

/** Where an element's box is in the viewport. */
export interface Position {
    left: number;
    top: number;
}

export interface DraggableOptions {
    /** What the user grabs. Defaults to the dragged element itself. */
    handle?: HTMLElement;
    /** Element the dragged element must stay inside. Defaults to the viewport. */
    boundary?: HTMLElement | null;
    /** Class added to the dragged element while dragging. Defaults to `dragging`. */
    className?: string;
    onStart?: (event: PointerEvent) => void;
    onMove?: (position: Position) => void;
    /** Called when the pointer is released, with the final position. */
    onEnd?: (position: Position) => void;
}

export interface Draggable {
    /**
     * Moves the element by the given distance, inside the boundary, and
     * returns its new position. Does nothing (returns `null`) during a drag.
     */
    moveBy(deltaX: number, deltaY: number): Position | null;
    /** Removes the listeners, ending a drag in progress. */
    destroy(): void;
}

/** The area an element can move in. */
interface Bounds {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

/** Everything that only exists while a drag is in progress. */
interface Drag {
    pointerId: number;
    bounds: Bounds;
    /** The element's `translate` when the drag started. */
    baseX: number;
    baseY: number;
    /** Where the pointer was pressed. */
    originX: number;
    originY: number;
    /** Position and size of the element when the drag started. */
    startLeft: number;
    startTop: number;
    width: number;
    height: number;
    /** Where inside the element the pointer grabbed it. */
    grabX: number;
    grabY: number;
    /** Latest pointer position, applied on the next animation frame. */
    pointerX: number;
    pointerY: number;
    /** How far the element has moved from where it started. */
    deltaX: number;
    deltaY: number;
    /** Whether the pointer has travelled far enough to not be a click. */
    moved: boolean;
    frame: number | null;
}

const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max);

/** Pointer capture throws for pointers the browser does not know, e.g. synthetic events. */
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

/** Swallows the click the browser sends right after a drag ends. */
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
 */
export function makeDraggable(
    el: HTMLElement,
    options: DraggableOptions = {}
): Draggable {
    const handle = options.handle ?? el;
    const boundary = options.boundary ?? null;
    const className = options.className ?? 'dragging';
    const previousTouchAction = handle.style.touchAction;

    let drag: Drag | null = null;

    /**
     * How far the element has been moved, read from its `translate` (in px) so
     * that moves made by other `makeDraggable` calls on it are kept.
     */
    const readOffset = (): [number, number] => {
        const [x, y] = el.style.translate
            .split(' ')
            .map((value) => parseFloat(value) || 0);
        return [x ?? 0, y ?? 0];
    };

    const setOffset = (x: number, y: number): void => {
        el.style.translate = `${x}px ${y}px`;
    };

    const currentBounds = (): Bounds =>
        boundary?.getBoundingClientRect() ?? {
            left: 0,
            top: 0,
            right: window.innerWidth,
            bottom: window.innerHeight,
        };

    /** The closest place to (`left`, `top`) where a `width`×`height` box fits in `bounds`. */
    const clampPosition = (
        bounds: Bounds,
        left: number,
        top: number,
        width: number,
        height: number
    ): Position => ({
        left: clamp(
            left,
            bounds.left,
            Math.max(bounds.left, bounds.right - width)
        ),
        top: clamp(
            top,
            bounds.top,
            Math.max(bounds.top, bounds.bottom - height)
        ),
    });

    const applyMove = (d: Drag): void => {
        const position = clampPosition(
            d.bounds,
            d.pointerX - d.grabX,
            d.pointerY - d.grabY,
            d.width,
            d.height
        );

        d.deltaX = Math.round(position.left - d.startLeft);
        d.deltaY = Math.round(position.top - d.startTop);
        setOffset(d.baseX + d.deltaX, d.baseY + d.deltaY);

        options.onMove?.(position);
    };

    const onMove = (event: PointerEvent): void => {
        const d = drag;
        if (!d) return;

        event.preventDefault();
        d.pointerX = event.clientX;
        d.pointerY = event.clientY;
        d.moved ||=
            Math.hypot(d.pointerX - d.originX, d.pointerY - d.originY) >
            CLICK_THRESHOLD;

        if (d.frame !== null) return;
        d.frame = requestAnimationFrame(() => {
            d.frame = null;
            applyMove(d);
        });
    };

    const endDrag = (): void => {
        const d = drag;
        if (!d) return;
        drag = null;

        tryCapture(handle, d.pointerId, false);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', endDrag);
        window.removeEventListener('pointercancel', endDrag);
        if (d.frame !== null) cancelAnimationFrame(d.frame);

        el.style.willChange = '';
        el.classList.remove(className);

        if (d.moved) suppressNextClick(handle);
        options.onEnd?.({
            left: Math.round(d.startLeft + d.deltaX),
            top: Math.round(d.startTop + d.deltaY),
        });
    };

    const startDrag = (event: PointerEvent): void => {
        if (drag || event.button !== 0) return;

        // Controls inside the handle keep their own behavior; the handle itself may be one.
        const interactive = (event.target as Element | null)?.closest(
            INTERACTIVE
        );
        if (
            interactive &&
            interactive !== handle &&
            handle.contains(interactive)
        ) {
            return;
        }

        // Cancelling pointerdown also cancels the focus a press would give, so
        // give it back (does nothing on a handle that cannot take focus).
        event.preventDefault();
        handle.focus({ preventScroll: true });

        // Measure once, at the start, so moving does not cause reflows.
        const rect = el.getBoundingClientRect();
        const [baseX, baseY] = readOffset();
        drag = {
            pointerId: event.pointerId,
            bounds: currentBounds(),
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
        };

        el.style.willChange = 'translate';
        el.classList.add(className);
        options.onStart?.(event);

        tryCapture(handle, event.pointerId, true);
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
    };

    // Without this the browser takes touch gestures for scrolling and cancels the drag.
    handle.style.touchAction = 'none';
    handle.addEventListener('pointerdown', startDrag);

    /** Moves the element by a distance, inside the boundary. Skips the write when nothing changes. */
    const shift = (deltaX: number, deltaY: number): Position => {
        const rect = el.getBoundingClientRect();
        const position = clampPosition(
            currentBounds(),
            rect.left + deltaX,
            rect.top + deltaY,
            rect.width,
            rect.height
        );
        const movedX = Math.round(position.left - rect.left);
        const movedY = Math.round(position.top - rect.top);
        if (movedX || movedY) {
            const [x, y] = readOffset();
            setOffset(x + movedX, y + movedY);
        }

        return {
            left: Math.round(position.left),
            top: Math.round(position.top),
        };
    };

    /**
     * Brings a moved element back inside the boundary after the boundary or the
     * element changed size. An element that was never moved is left where its
     * layout put it.
     */
    const fit = (): void => {
        const [x, y] = readOffset();
        if (drag || (!x && !y)) return;
        shift(0, 0);
    };

    const resizeObserver =
        typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    resizeObserver?.observe(el);
    if (boundary) resizeObserver?.observe(boundary);
    window.addEventListener('resize', fit);

    return {
        moveBy(deltaX, deltaY) {
            return drag ? null : shift(deltaX, deltaY);
        },

        destroy() {
            handle.removeEventListener('pointerdown', startDrag);
            handle.style.touchAction = previousTouchAction;
            resizeObserver?.disconnect();
            window.removeEventListener('resize', fit);
            endDrag();
        },
    };
}
