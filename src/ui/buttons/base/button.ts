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
 * Renders a real `<button>` with an icon span and a label span.
 * The host's own children are replaced on render: set the label with `text`.
 *
 * Without `text`, the accessible name comes from `aria-label`, then `title`,
 * then a default label.
 *
 * `aria-expanded` and `aria-controls` set on the host go to the inner button,
 * which is the control: for a button that shows or hides something.
 *
 * Subclasses extend `observedAttributes` and override `afterRender` /
 * `attributeChangedCallback` (calling `super`) to add their own behavior.
 */
class Button<
    E extends ButtonElements = ButtonElements,
> extends WebComponent<E> {
    static readonly tagName: string = ButtonConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the button follows: its text, icon, title, name and state. */
    static get observedAttributes(): string[] {
        return [...ButtonConstants.OBSERVED_ATTRIBUTES];
    }

    /** The label of the button. */
    get text(): string {
        return this.getAttribute('text') ?? '';
    }

    set text(value: string) {
        this.setAttribute('text', value);
    }

    /** The classes of the icon, as in Font Awesome (`fa-solid fa-house`). */
    get icon(): string {
        return this.getAttribute('icon') ?? '';
    }

    set icon(value: string) {
        this.setAttribute('icon', value);
    }

    /**
     * Where the icon is in relation to the label. Not observed: it is styled
     * entirely by a CSS attribute selector.
     */
    get iconPosition(): ButtonIconPosition {
        return this.getAttribute('icon-position') === 'end' ? 'end' : 'start';
    }

    set iconPosition(value: ButtonIconPosition) {
        this.setAttribute('icon-position', value);
    }

    /** Whether the button cannot be used. */
    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
    }

    /** Puts the attributes of the host in the inner button: label, icon, state and name. */
    afterRender(): void {
        const { control, label } = this.elems;
        control.disabled = this.disabled;
        label.textContent = this.text;
        this.#setIcon(this.icon);
        for (const name of ButtonConstants.FORWARDED_ARIA) {
            this.#forwardAria(name);
        }
        this.#syncAccessibleName();
    }

    /**
     * Puts what changed in the inner button. It does nothing before the
     * button is rendered.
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
        if (oldValue === newValue || !this.rendered) return;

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
                // Through the getter, not `newValue`: a subclass can have a
                // default icon for when the attribute is empty or removed.
                this.#setIcon(this.icon);
                return;

            case 'disabled':
                this.elems.control.disabled = newValue !== null;
                return;

            case 'aria-expanded':
            case 'aria-controls':
                this.#forwardAria(name);
                return;
        }
    }

    /**
     * Like the native `focus()`, does nothing until the button has rendered.
     *
     * @param options - What the native `focus()` takes.
     */
    focus(options?: FocusOptions): void {
        if (this.rendered) this.elems.control.focus(options);
    }

    /** Like the native `blur()`, does nothing until the button has rendered. */
    blur(): void {
        if (this.rendered) this.elems.control.blur();
    }

    /** @returns The markup: the `<button>` with its icon and its label. */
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
     *
     * @param classNames - The classes of the icon, as in Font Awesome.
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
     * Copies one ARIA attribute from the (non-focusable) host to the inner
     * control, and removes it there when the host no longer has it.
     *
     * @param name - The attribute.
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
