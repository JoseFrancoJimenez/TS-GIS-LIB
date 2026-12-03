import './switch.css';
import * as SwitchConstants from './switch.constants';
import type { SwitchElements, SwitchLabelPosition } from './switch.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { syncAccessibleName } from '@/utils/dom';

const css = SwitchConstants.CSS_CLASSES;

/**
 * Switch component (APG pattern: Switch): an on/off setting with a fixed label.
 *
 * Wraps a native `<input type="checkbox" role="switch">`, so keyboard, focus
 * and the bubbling `change` event come from the browser. The `checked`
 * attribute holds the state and follows user changes.
 *
 * The label sits after the track by default; `label-position="start"` puts
 * it before.
 *
 * Without `text`, the accessible name comes from `aria-label`, then `title`,
 * then a default label.
 */
class Switch extends WebComponent<SwitchElements> {
    static readonly tagName: string = SwitchConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the switch follows: its text, state, title and name. */
    static get observedAttributes(): string[] {
        return [...SwitchConstants.OBSERVED_ATTRIBUTES];
    }

    /** The label of the switch. */
    get text(): string {
        return this.getAttribute('text') ?? '';
    }

    set text(value: string) {
        this.setAttribute('text', value);
    }

    /**
     * Where the label is in relation to the track. Not observed: it is styled
     * entirely by a CSS attribute selector.
     */
    get labelPosition(): SwitchLabelPosition {
        return this.getAttribute('label-position') === 'start'
            ? 'start'
            : 'end';
    }

    set labelPosition(value: SwitchLabelPosition) {
        this.setAttribute('label-position', value);
    }

    /** Whether the switch is on. */
    get checked(): boolean {
        return this.hasAttribute('checked');
    }

    set checked(value: boolean) {
        this.toggleAttribute('checked', value);
    }

    /** Whether the switch cannot be used. */
    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
    }

    /** Puts the attributes of the host in the inner input: state, label and name. */
    afterRender(): void {
        const { control, label } = this.elems;
        control.checked = this.checked;
        control.disabled = this.disabled;
        label.textContent = this.text;
        this.#syncAccessibleName();
        control.addEventListener('change', this.#onChange);
    }

    /**
     * Puts what changed in the inner input. It does nothing before the switch
     * is rendered.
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
                this.elems.label.textContent = this.text;
                this.#syncAccessibleName();
                break;
            case 'title':
            case 'aria-label':
                this.#syncAccessibleName();
                break;
            case 'checked':
                this.elems.control.checked = this.checked;
                break;
            case 'disabled':
                this.elems.control.disabled = this.disabled;
                break;
        }
    }

    /**
     * Like the native `focus()`, does nothing until the switch has rendered.
     *
     * @param options - What the native `focus()` takes.
     */
    focus(options?: FocusOptions): void {
        if (this.rendered) this.elems.control.focus(options);
    }

    /** Like the native `blur()`, does nothing until the switch has rendered. */
    blur(): void {
        if (this.rendered) this.elems.control.blur();
    }

    /** @returns The markup: the checkbox with its track and its label. */
    html(): string {
        return `
            <label class="${css.element}">
                <input type="checkbox" role="switch" class="${css.control}" data-elem="control" />
                <span class="${css.track}" aria-hidden="true"></span>
                <span class="${css.label}" data-elem="label"></span>
            </label>
        `;
    }

    /**
     * Names the input when visible text does not: see `syncAccessibleName`.
     */
    #syncAccessibleName(): void {
        syncAccessibleName(
            this,
            this.elems.control,
            Boolean(this.text),
            SwitchConstants.DEFAULT_LABEL
        );
    }

    /** The user flipped the input: the state is the attribute. */
    #onChange = (): void => {
        this.checked = this.elems.control.checked;
    };
}

/** Registers the switch as a custom element. */
customElements.define(Switch.tagName, Switch);

export { Switch };
