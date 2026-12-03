import './drag-button.css';
import * as DragButtonConstants from './drag-button.constants';
import { Button } from '@/ui/buttons';
import { makeDraggable } from '@/utils/draggable';
import type { Draggable, Position } from '@/utils/draggable.types';

const { WARNINGS, KEY_DIRECTIONS } = DragButtonConstants;

/**
 * Drag button: a handle that moves another element. It is what makes a
 * `Popup` movable: put it in the popup's header (`slot="actions"`) with
 * `target="popup-component"`.
 *
 * It moves its parent element, or the closest ancestor matching the `target`
 * selector, and keeps it inside its own parent (the target's container). Drag
 * it with the pointer, or focus it and use the arrow keys (Shift for bigger
 * steps). The target moves with CSS `translate`, so it stays in the layout, and
 * gets the `dragging` class while it is dragged.
 *
 * Every move ends with a bubbling `change` event whose `detail` is the
 * target's new `{ left, top }`. A disabled button does not move anything.
 *
 * It has no default icon or title: give it an `icon` and a `title` (or `text`),
 * so it has a visible shape and an accessible name.
 *
 * In development it warns when no target can be found.
 */
class DragButton extends Button {
    static readonly tagName: string = DragButtonConstants.tagName;

    /** The attributes the button follows: the ones of `Button` and `target`. */
    static get observedAttributes(): string[] {
        return [
            ...super.observedAttributes,
            ...DragButtonConstants.OBSERVED_ATTRIBUTES,
        ];
    }

    /** The active dragging behavior; `null` while disabled or without a target. */
    #draggable: Draggable | null = null;

    /** Selector of the ancestor to move. Empty: the parent element. */
    get target(): string {
        return this.getAttribute('target') ?? '';
    }

    set target(value: string) {
        this.setAttribute('target', value);
    }

    /** Adds keyboard moving and starts dragging the target. */
    afterRender(): void {
        super.afterRender();
        this.elems.control.addEventListener('keydown', this.#onKeyDown);
        this.#bind();
    }

    /**
     * Rebuilds the dragging behavior when `target` or `disabled` change.
     *
     * @param name - The attribute that changed.
     * @param oldValue - What it was, or `null` if it was not there.
     * @param newValue - What it is, or `null` if it was taken off.
     */
    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        super.attributeChangedCallback(name, oldValue, newValue);
        if (name === 'target' || name === 'disabled') this.#bind();
    }

    /**
     * Moves the target with the arrow keys: `KEY_STEP` px, or more with Shift.
     *
     * @param event - The key.
     */
    #onKeyDown = (event: KeyboardEvent): void => {
        const direction = KEY_DIRECTIONS[event.key];
        const hasShortcutModifier =
            event.ctrlKey || event.altKey || event.metaKey;
        if (!direction || hasShortcutModifier) return;

        event.preventDefault();
        const step = event.shiftKey
            ? DragButtonConstants.KEY_STEP_LARGE
            : DragButtonConstants.KEY_STEP;
        const position = this.#draggable?.moveBy(
            direction[0] * step,
            direction[1] * step
        );
        if (position) this.#dispatchChange(position);
    };

    /**
     * Dispatches a bubbling `change` with the target's new position.
     *
     * @param position - Where the target is now.
     */
    #dispatchChange(position: Position): void {
        this.dispatchEvent(
            new CustomEvent<Position>(DragButtonConstants.CHANGE_EVENT, {
                bubbles: true,
                detail: position,
            })
        );
    }

    /** @returns The element to move: the closest ancestor matching `target`, or the parent; `null` if there is none or the selector is not valid. */
    #resolveTarget(): HTMLElement | null {
        const selector = this.target;
        if (!selector) return this.parentElement;

        try {
            return this.parentElement?.closest<HTMLElement>(selector) ?? null;
        } catch {
            return null; // Invalid selector.
        }
    }

    /**
     * (Re)creates the dragging behavior for the current target and state.
     * Does nothing before the first render, or while disabled.
     */
    #bind(): void {
        this.#unbind();
        if (!this.rendered || this.disabled) return;

        const target = this.#resolveTarget();
        if (!target) {
            if (import.meta.env.DEV) {
                console.warn(WARNINGS.targetNotFound(this.target));
            }
            return;
        }

        this.#draggable = makeDraggable(target, {
            handle: this.elems.control,
            boundary: target.parentElement,
            onEnd: (position) => this.#dispatchChange(position),
        });
    }

    /** Stops dragging the target, ending a drag in progress. */
    #unbind(): void {
        this.#draggable?.destroy();
        this.#draggable = null;
    }
}

/** Registers the drag button as a custom element. */
customElements.define(DragButton.tagName, DragButton);

export { DragButton };
