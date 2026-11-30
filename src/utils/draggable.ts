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

/**
 * How far an element has been moved, read from its `translate` (in px) so that
 * moves made by other `makeDraggable` calls on it are kept.
 */
const readOffset = (el: HTMLElement): [number, number] => {
    const [x, y] = el.style.translate
        .split(' ')
        .map((value) => parseFloat(value) || 0);
    return [x ?? 0, y ?? 0];
};

const setOffset = (el: HTMLElement, x: number, y: number): void => {
    el.style.translate = `${x}px ${y}px`;
};

/** The boundary's box, or the viewport when there is no boundary. */
const boundsOf = (boundary: HTMLElement | null): Bounds =>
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
    left: clamp(left, bounds.left, Math.max(bounds.left, bounds.right - width)),
    top: clamp(top, bounds.top, Math.max(bounds.top, bounds.bottom - height)),
});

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
 * Whether the press is on a control inside the handle (not the handle itself):
 * those keep their own behavior.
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
    readonly #el: HTMLElement;
    readonly #handle: HTMLElement;
    readonly #boundary: HTMLElement | null;
    readonly #className: string;
    readonly #options: DraggableOptions;
    readonly #previousTouchAction: string;
    readonly #resizeObserver: ResizeObserver | null;

    #drag: Drag | null = null;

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

    moveBy(deltaX: number, deltaY: number): Position | null {
        return this.#drag ? null : this.#shift(deltaX, deltaY);
    }

    destroy(): void {
        this.#handle.removeEventListener('pointerdown', this.#onPointerDown);
        this.#handle.style.touchAction = this.#previousTouchAction;
        this.#resizeObserver?.disconnect();
        window.removeEventListener('resize', this.#fit);
        this.#endDrag();
    }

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

    /** Puts the element where the pointer is, inside the boundary. */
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

    /** Moves the element by a distance, inside the boundary. Skips the write when nothing changes. */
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
 */
export function makeDraggable(
    el: HTMLElement,
    options: DraggableOptions = {}
): Draggable {
    return new ElementDragger(el, options);
}
