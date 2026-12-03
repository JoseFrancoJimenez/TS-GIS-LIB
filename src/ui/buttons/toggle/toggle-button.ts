import { Button } from '../base/button';
import * as ToggleButtonConstants from './toggle-button.constants';

/**
 * Toggle button (APG pattern: Button, toggle): an action or mode that is on or off.
 *
 * The `pressed` attribute holds the state and is mirrored to `aria-pressed`
 * on the inner button. Each click flips it and dispatches a bubbling `change`
 * event. Keep the label fixed: only the state changes, not the text.
 */
class ToggleButton extends Button {
    static readonly tagName: string = ToggleButtonConstants.tagName;

    /** The attributes the button follows: the ones of `Button` and `pressed`. */
    static get observedAttributes(): string[] {
        return [...ToggleButtonConstants.OBSERVED_ATTRIBUTES];
    }

    /** Whether the button is on. */
    get pressed(): boolean {
        return this.hasAttribute('pressed');
    }

    set pressed(value: boolean) {
        this.toggleAttribute('pressed', value);
    }

    /** Shows the state, and flips it on each click. */
    afterRender(): void {
        super.afterRender();
        this.#syncPressed();
        this.addEventListener('click', this.#onClick);
    }

    /**
     * Also mirrors `pressed` to the inner button.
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
        if (name === 'pressed' && this.rendered) this.#syncPressed();
    }

    /** A click flips the state and says so with `change`, unless the button is disabled. */
    #onClick = (): void => {
        if (this.disabled) return;

        this.pressed = !this.pressed;
        this.dispatchEvent(
            new Event(ToggleButtonConstants.CHANGE_EVENT, { bubbles: true })
        );
    };

    /** Puts the state in `aria-pressed` of the inner button. */
    #syncPressed(): void {
        this.elems.control.setAttribute('aria-pressed', String(this.pressed));
    }
}

/** Registers the toggle button as a custom element. */
customElements.define(ToggleButton.tagName, ToggleButton);

export { ToggleButton };
