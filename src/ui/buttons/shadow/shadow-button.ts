import './shadow-button.global.css';
import buttonStyles from './shadow-button.css?inline';
import * as ShadowButtonConstants from './shadow-button.constants';
import type { ShadowButtonElements } from './shadow-button.types';
import type { ButtonIconPosition } from '../base/button.types';
import { ShadowWebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { syncAccessibleName } from '@/utils/dom';

const css = ShadowButtonConstants.CSS_CLASSES;

/**
 * Button that renders in a shadow root: the same attributes and the same
 * look as `Button` (`text`, `icon`, `icon-position`, `disabled`, and the
 * `--button-component-*` variables), but its inner `<button>` and its styles
 * are isolated from the page, so a page rule such as `button { ... }` does not
 * reach it.
 *
 * It cannot extend `Button`, which extends `WebComponent`: it extends
 * `ShadowWebComponent` and repeats the few lines of behavior (the constants,
 * the types and `syncAccessibleName()` are shared).
 *
 * What is different from `Button`:
 * - **The icon** is an `<i>` that the button adds to its own children, with
 *   `slot="icon"`, and the browser shows it where the slot is. It stays in the
 *   page's DOM, which is what lets an icon font loaded by the page (Font
 *   Awesome) style it: the font's CSS does not reach inside a shadow root.
 *   A page can also put its own element there (`<i slot="icon">`).
 * - **Focus**: the shadow root delegates it, so the host's `focus()` and a
 *   click on the host both reach the inner button, and the host's `tabindex`
 *   governs the whole button. `focus()` and `blur()` need no override.
 * - **Customizing**: variables, as before, plus `::part(control)` and
 *   `::part(label)`.
 * - **From outside**, the inner button is not visible: a `querySelector()` of
 *   the page does not find it. The Toolbar knows: it takes the host, which
 *   delegates focus, as the control of the item (tab stop, arrow keys and
 *   `disabled` all go through the host).
 */
class ShadowButton extends ShadowWebComponent<ShadowButtonElements> {
    static readonly tagName: string = ShadowButtonConstants.tagName;
    static readonly rootClass: RootClasses = css.root;
    static readonly styles = buttonStyles;
    static readonly shadowOptions: ShadowRootInit = {
        mode: 'open',
        delegatesFocus: true,
    };

    static get observedAttributes(): string[] {
        return [...ShadowButtonConstants.OBSERVED_ATTRIBUTES];
    }

    /** The `<i>` this button made from the `icon` attribute. */
    #icon: HTMLElement | null = null;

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

    /** Syncs the freshly rendered `elems` with the current host attributes. */
    afterRender(): void {
        const { control, label } = this.elems;
        control.disabled = this.disabled;
        label.textContent = this.text;
        this.#setIcon(this.icon);
        this.#syncAccessibleName();
    }

    /** Synchronizes changes to observed host attributes with the inner button. */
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
        }
    }

    /** Returns the markup inside the shadow root. */
    html(): string {
        return `
            <button type="button" class="${css.control}" part="control" data-elem="control">
                <slot name="icon"></slot>
                <span class="${css.label}" part="label" data-elem="label"></span>
            </button>
        `;
    }

    /**
     * Replaces the icon with an `<i>` using the given class names, or removes
     * it when empty. The `<i>` goes to the host, with `slot="icon"`.
     */
    #setIcon(classNames: string): void {
        this.#icon?.remove();
        this.#icon = null;
        if (!classNames) return;

        const element = document.createElement('i');
        element.className = classNames;
        element.setAttribute('aria-hidden', 'true');
        this.#icon = element;
        this.addContent(element, 'icon');
    }

    /** Names the inner button when visible text does not: see `syncAccessibleName`. */
    #syncAccessibleName(): void {
        syncAccessibleName(
            this,
            this.elems.control,
            Boolean(this.text),
            ShadowButtonConstants.DEFAULT_LABEL
        );
    }
}

/** Registers the shadow button as a custom element. */
customElements.define(ShadowButton.tagName, ShadowButton);

export { ShadowButton };
