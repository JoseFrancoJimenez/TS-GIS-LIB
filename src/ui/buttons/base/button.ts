import './button.css';
import * as ButtonConstants from './button.constants';
import type { ButtonElements, ButtonIconPosition } from './button.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { syncAccessibleName } from '@/utils/dom';

const css = ButtonConstants.CSS_CLASSES;

/**
 * Button component.
 *
 * Renders a real `<button>` in light DOM with an icon span and a label span.
 * The host's own children are replaced on render: set the label with `text`.
 *
 * Without `text`, the accessible name comes from `aria-label`, then `title`,
 * then a default label.
 *
 * Subclasses extend `observedAttributes` and override `afterRender` /
 * `attributeChangedCallback` (calling `super`) to add their own behavior.
 * They can also override `forwardedAria` to forward ARIA attributes from the
 * host to the inner button.
 */
class Button<
    E extends ButtonElements = ButtonElements,
> extends WebComponent<E> {
    static readonly tagName: string = ButtonConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...ButtonConstants.OBSERVED_ATTRIBUTES];
    }

    get text(): string {
        return this.getAttribute('text') ?? '';
    }

    set text(value: string) {
        this.setAttribute('text', value);
    }

    get icon(): string {
        return this.getAttribute('icon') ?? '';
    }

    set icon(value: string) {
        this.setAttribute('icon', value);
    }

    // Not observed: icon-position is styled entirely by a CSS attribute selector.
    get iconPosition(): ButtonIconPosition {
        return this.getAttribute('icon-position') === 'end' ? 'end' : 'start';
    }

    set iconPosition(value: ButtonIconPosition) {
        this.setAttribute('icon-position', value);
    }

    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
    }

    /** ARIA attributes forwarded from the host to the inner button. */
    protected get forwardedAria(): readonly string[] {
        return ButtonConstants.FORWARDED_ARIA;
    }

    /**
     * Syncs the freshly rendered `elems` with the current host attributes.
     */
    afterRender(): void {
        const { control, label } = this.elems;
        control.disabled = this.disabled;
        label.textContent = this.text;
        this.#setIcon(this.icon);
        for (const name of this.forwardedAria) {
            this.#forwardAria(name);
        }
        this.#syncAccessibleName();
    }

    /**
     * Synchronizes changes to observed host attributes with the inner button.
     */
    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (!this.rendered || oldValue === newValue) return;

        switch (name) {
            case 'text':
                this.elems.label.textContent = newValue ?? '';
                this.#syncAccessibleName();
                return;

            case 'title':
            case 'aria-label':
                this.#syncAccessibleName();
                return;

            case 'icon':
                this.#setIcon(newValue ?? '');
                return;

            case 'disabled':
                this.elems.control.disabled = newValue !== null;
                return;

            default:
                if (this.forwardedAria.includes(name)) {
                    this.#forwardAria(name);
                }
        }
    }

    /** Like the native `focus()`, does nothing until the button has rendered. */
    focus(options?: FocusOptions): void {
        if (this.rendered) this.elems.control.focus(options);
    }

    /** Like the native `blur()`, does nothing until the button has rendered. */
    blur(): void {
        if (this.rendered) this.elems.control.blur();
    }

    /**
     * Returns the internal markup of the component.
     */
    html(): string {
        return `
            <button type="button" class="${css.control}" data-elem="control">
                <span class="${css.icon}" aria-hidden="true" data-elem="icon"></span>
                <span class="${css.label}" data-elem="label"></span>
            </button>
        `;
    }

    /**
     * Replaces the icon with an `<i>` using the given class names, or clears it when empty.
     */
    #setIcon(classNames: string): void {
        const { icon } = this.elems;
        icon.replaceChildren();
        if (!classNames) return;

        const element = document.createElement('i');
        element.className = classNames;
        icon.append(element);
    }

    /**
     * Forwards one ARIA attribute from the (non-focusable) host to the inner control.
     */
    #forwardAria(name: string): void {
        const { control } = this.elems;
        const value = this.getAttribute(name);
        if (value !== null) control.setAttribute(name, value);
        else control.removeAttribute(name);
    }

    /**
     * Names the inner button when visible text does not: see `syncAccessibleName`.
     */
    #syncAccessibleName(): void {
        syncAccessibleName(
            this,
            this.elems.control,
            Boolean(this.text),
            ButtonConstants.DEFAULT_LABEL
        );
    }
}

/** Registers the button as a custom element. */
customElements.define(Button.tagName, Button);

export { Button };
