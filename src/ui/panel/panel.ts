import './panel.css';
import * as PanelConstants from './panel.constants';
import type { PanelElements, PanelOpenChangeDetail } from './panel.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';

const css = PanelConstants.CSS_CLASSES;

/**
 * Panel component: a closable panel with a header label that holds any
 * content. It does not position itself, so it works as a card in the normal
 * flow of a page, or placed with CSS on a positioned element (like the map)
 * to float over it. A container such as the map shell can also hold it.
 *
 * ```typescript
 * const panel = new Panel();
 * panel.label = 'Layers';
 * panel.content = tableOfContents;
 * panel.open = true;
 * shell.addContent(panel, 'topLeft');
 * ```
 *
 * - `open` attribute: the state. A closed panel is hidden.
 * - `label` attribute: the header text, also the panel's accessible name.
 * - Children of the host go into the panel when it renders. `content`
 *   replaces the panel content and `addContent()` appends to it.
 * - Header actions: a child with `slot="actions"`, or `addContent(node,
 *   'actions')`, goes in the header, before the close button. Use it for
 *   small icon buttons.
 * - The close button and Escape close it. Every change of state dispatches a
 *   bubbling `openchange` event with `{ open }` as detail.
 * - `closable="false"` removes the close button and ignores Escape, for a
 *   panel only the application opens and closes (`open` still works).
 *
 * To keep a panel inside the map it floats over, place it with
 * `position: absolute` against the map (a corner of the map shell) and set
 * `--panel-max-width: stretch` and `--panel-max-height: stretch`: the panel
 * then never grows past the room left from where it is to the edge of the map,
 * and its content scrolls.
 *
 * CSS variables on the host: `--panel-width`, `--panel-content-max-height`,
 * `--panel-padding`, `--panel-background`, `--panel-color`,
 * `--panel-border-color`, `--panel-radius`, `--panel-shadow`,
 * `--panel-max-width` and `--panel-max-height`.
 */
class Panel extends WebComponent<PanelElements> {
    static readonly tagName: string = PanelConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the panel follows: `open`, `label` and `closable`. */
    static get observedAttributes(): string[] {
        return [...PanelConstants.OBSERVED_ATTRIBUTES];
    }

    /** Whether the panel is open. */
    get open(): boolean {
        return this.hasAttribute('open');
    }

    /** @param value - `true` to open the panel; `openchange` says it changed. */
    set open(value: boolean) {
        this.toggleAttribute('open', value);
    }

    /** Header text. */
    get label(): string {
        return this.getAttribute('label') ?? '';
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    /**
     * Whether the user can close it (the close button and Escape). It is
     * `true` unless the attribute is `closable="false"`.
     */
    get closable(): boolean {
        return this.getAttribute('closable') !== 'false';
    }

    set closable(value: boolean) {
        this.setAttribute('closable', String(value));
    }

    /**
     * Replaces the panel content.
     *
     * @param value - The new content.
     */
    set content(value: HTMLElement) {
        this.whenRendered(() => this.elems.content.replaceChildren(value));
    }

    /** Opens it when closed, closes it when open. */
    toggle(): void {
        this.open = !this.open;
    }

    /** Fills the panel and wires the close button and Escape. */
    afterRender(): void {
        this.#syncLabel();
        this.elems.close.addEventListener('click', this.#onCloseClick);
        this.addEventListener('keydown', this.#onKeyDown);
    }

    /**
     * Announces the state the attributes change to, and syncs the label.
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
        if (oldValue === newValue) return;

        switch (name) {
            case 'label':
                if (this.rendered) this.#syncLabel();
                break;

            case 'open': {
                const open = newValue !== null;
                // Changing the attribute value is not a change of state.
                if (open === (oldValue !== null)) break;
                this.dispatchEvent(
                    new CustomEvent<PanelOpenChangeDetail>(
                        PanelConstants.OPEN_CHANGE_EVENT,
                        { detail: { open }, bubbles: true }
                    )
                );
                break;
            }
        }
    }

    /** @returns The markup: the header (label, actions and close button) and the content. The label is set with `textContent`, never parsed as HTML. */
    html(): string {
        return `
            <div class="${css.body}" role="region" data-elem="body">
                <div class="${css.header}">
                    <span class="${css.label}" data-elem="label"></span>
                    <span class="${css.actions}" data-elem="actions" data-slot="actions"></span>
                    <${Button.tagName} class="${css.close}" icon="fa-solid fa-xmark" title="Close" data-elem="close"></${Button.tagName}>
                </div>
                <div class="${css.content}" data-elem="content" data-slot></div>
            </div>
        `;
    }

    /** Shows the label in the header and names the panel with it. */
    #syncLabel(): void {
        const { label, body } = this.elems;
        label.textContent = this.label;
        if (this.label) body.setAttribute('aria-label', this.label);
        else body.removeAttribute('aria-label');
    }

    /** The user pressed the close button. */
    #onCloseClick = (): void => {
        this.open = false;
    };

    /**
     * Escape closes it, unless it cannot be closed or someone handled the key.
     *
     * @param event - The key.
     */
    #onKeyDown = (event: KeyboardEvent): void => {
        if (
            event.key === 'Escape' &&
            this.open &&
            this.closable &&
            !event.defaultPrevented
        ) {
            this.open = false;
        }
    };
}

/** Registers the panel as a custom element. */
customElements.define(Panel.tagName, Panel);

export { Panel };
