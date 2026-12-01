/** Where an element's box is in the viewport. */
interface Position {
    left: number;
    top: number;
}

interface DraggableOptions {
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

interface Draggable {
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

export type { Position, DraggableOptions, Draggable, Bounds, Drag };
