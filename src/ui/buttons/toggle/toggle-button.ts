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

    static get observedAttributes(): string[] {
        return [...ToggleButtonConstants.OBSERVED_ATTRIBUTES];
    }

    get pressed(): boolean {
        return this.hasAttribute('pressed');
    }

    set pressed(value: boolean) {
        this.toggleAttribute('pressed', value);
    }

    afterRender(): void {
        super.afterRender();
        this.#syncPressed();
        this.addEventListener('click', this.#onClick);
    }

    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        super.attributeChangedCallback(name, oldValue, newValue);
        if (name === 'pressed' && this.rendered) this.#syncPressed();
    }

    #onClick = (): void => {
        if (this.disabled) return;

        this.pressed = !this.pressed;
        this.dispatchEvent(new Event('change', { bubbles: true }));
    };

    #syncPressed(): void {
        this.elems.control.setAttribute('aria-pressed', String(this.pressed));
    }
}

/** Registers the toggle button as a custom element. */
customElements.define(ToggleButton.tagName, ToggleButton);

export { ToggleButton };
