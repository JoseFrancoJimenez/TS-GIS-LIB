import { Button } from '../base/button';
import * as DisclosureButtonConstants from './disclosure-button.constants';

const { WARNINGS } = DisclosureButtonConstants;

/**
 * Disclosure button (APG pattern: Disclosure): shows or hides other content.
 *
 * The host `aria-expanded` attribute holds the state (defaults to `false`) and
 * is forwarded to the inner button by `Button`. `aria-controls` lists the id(s)
 * of the element(s) to show or hide: their `hidden` property follows the state.
 * Each click flips the state and dispatches a bubbling `change` event.
 *
 * In development it warns when `aria-controls` is missing or points to an
 * element that does not exist.
 */
class DisclosureButton extends Button {
    static readonly tagName: string = DisclosureButtonConstants.tagName;

    static get observedAttributes(): string[] {
        return [...DisclosureButtonConstants.OBSERVED_ATTRIBUTES];
    }

    protected get forwardedAria(): readonly string[] {
        return DisclosureButtonConstants.FORWARDED_ARIA;
    }

    get expanded(): boolean {
        return this.getAttribute('aria-expanded') === 'true';
    }

    set expanded(value: boolean) {
        this.setAttribute('aria-expanded', String(value));
    }

    afterRender(): void {
        super.afterRender();

        if (!this.hasAttribute('aria-expanded')) this.expanded = false;
        if (!this.hasAttribute('aria-controls')) {
            this.#warn(WARNINGS.missingControls);
        }
        this.#syncTargets();
        this.addEventListener('click', this.#onClick);
    }

    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        super.attributeChangedCallback(name, oldValue, newValue);
        if (
            this.rendered &&
            (name === 'aria-expanded' || name === 'aria-controls')
        ) {
            this.#syncTargets();
        }
    }

    #onClick = (): void => {
        if (this.disabled) return;

        this.expanded = !this.expanded;
        this.#warnIfTargetNotFound();
        this.dispatchEvent(new Event('change', { bubbles: true }));
    };

    /** Ids listed in `aria-controls` (it may hold several, space separated). */
    #controlIds(): string[] {
        return (this.getAttribute('aria-controls') ?? '')
            .split(/\s+/)
            .filter(Boolean);
    }

    #targets(): HTMLElement[] {
        const root = this.getRootNode() as Document | ShadowRoot;
        return this.#controlIds()
            .map((id) => root.getElementById(id))
            .filter((element): element is HTMLElement => element !== null);
    }

    /** Makes the controlled elements follow the expanded state. */
    #syncTargets(): void {
        const hidden = !this.expanded;
        for (const target of this.#targets()) target.hidden = hidden;
    }

    #warnIfTargetNotFound(): void {
        const ids = this.#controlIds();
        if (ids.length > 0 && this.#targets().length === 0) {
            this.#warn(WARNINGS.targetNotFound(ids.join(' ')));
        }
    }

    #warn(message: string): void {
        if (import.meta.env.DEV) console.warn(message);
    }
}

/** Registers the disclosure button as a custom element. */
customElements.define(DisclosureButton.tagName, DisclosureButton);

export { DisclosureButton };
