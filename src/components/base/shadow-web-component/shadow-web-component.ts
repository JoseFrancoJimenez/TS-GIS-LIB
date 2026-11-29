import { WARNINGS } from './shadow-web-component.constants';
import { WebComponent } from '../web-component/web-component';

/** The sheets built so far, by CSS text: see `sharedSheet()`. */
const sheets = new Map<string, CSSStyleSheet>();

/** Whether the browser can share a stylesheet between shadow roots. */
const canAdoptStyleSheets = (): boolean =>
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype &&
    'adoptedStyleSheets' in ShadowRoot.prototype;

/** The one sheet for `text`, which every shadow root with it adopts. */
const sharedSheet = (text: string): CSSStyleSheet => {
    let sheet = sheets.get(text);
    if (!sheet) {
        sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        sheets.set(text, sheet);
    }
    return sheet;
};

/**
 * A `WebComponent` that renders into a shadow root instead of the host, so its
 * markup and styles are isolated from the page. `render()`, `elems`, the hooks
 * and `rootClass` (on the host) work as in `WebComponent`, with these
 * differences:
 *
 * - Slots are the browser's own: the template has `<slot>` and
 *   `<slot name="x">`, not `data-slot`. The host's children are not moved: they
 *   stay in the light DOM, where the page's styles reach them, and the browser
 *   shows them where the slot is. `addContent()` appends to the host, and sets
 *   `slot` on an element that names one. A child whose slot does not exist is
 *   not shown by the browser; `addContent()` does not add it, and warns in
 *   development.
 * - Styles do not come from the page: list them in `static readonly styles`
 *   (CSS text, from `import css from './x.css?inline'`). All the instances
 *   share them. Style the host with `:host`.
 * - What the component is inside is not visible from outside: the page's
 *   `querySelector()` does not reach it, and an event the browser does not
 *   mark as `composed` (such as the native `change`) does not leave the shadow
 *   root. Code that has to reach in uses `root`, from a subclass. CSS variables
 *   do cross the boundary, so they are how the page customizes it.
 *
 * ```typescript
 * class Card extends ShadowWebComponent {
 *   static readonly styles = css;
 *   static readonly shadowOptions = { mode: 'open', delegatesFocus: true };
 *
 *   html() {
 *     return `<div class="card"><slot></slot></div>`;
 *   }
 * }
 * ```
 */
class ShadowWebComponent<
    T extends Record<string, HTMLElement> = Record<string, HTMLElement>,
> extends WebComponent<T> {
    /**
     * Options of `attachShadow()`: an open root by default. Add
     * `delegatesFocus: true` for a host that focuses its first focusable
     * element, and whose `tabindex` then governs the whole component.
     */
    static readonly shadowOptions: ShadowRootInit = { mode: 'open' };

    /** CSS text of the component: a string, or a list of them. */
    static readonly styles: string | readonly string[] = '';

    #shadow: ShadowRoot;

    constructor() {
        super();
        const { shadowOptions } = this.constructor as typeof ShadowWebComponent;
        this.#shadow = this.attachShadow(shadowOptions);
    }

    /** The shadow root. */
    protected override get root(): ShadowRoot {
        return this.#shadow;
    }

    /**
     * None: the host's children stay where they are, in the light DOM, and the
     * browser shows them in the slots. Taking them out and putting them back
     * would disconnect and reconnect the components among them.
     */
    protected override get childrenToPlace(): Node[] {
        return [];
    }

    /** Puts the template in the shadow root, with the styles. */
    protected override attach(fragment: DocumentFragment): void {
        this.#applyStyles(fragment);
        super.attach(fragment);
    }

    /**
     * Adds `node` to the host so the browser shows it in the slot of the shadow
     * root named `slot`. Without that slot, or when a text node asks for a
     * named one, it is not added.
     */
    protected override place(node: Node, slot: string): void {
        const selector = slot
            ? `slot[name="${slot.replace(/"/g, '\\"')}"]`
            : 'slot:not([name])';
        if (!this.#shadow.querySelector(selector)) {
            if (import.meta.env.DEV) {
                console.warn(WARNINGS.slotNotFound(this.localName, slot, node));
            }
            return;
        }

        if (slot) {
            if (!(node instanceof Element)) {
                if (import.meta.env.DEV) {
                    console.warn(
                        WARNINGS.textInNamedSlot(this.localName, slot)
                    );
                }
                return;
            }
            node.slot = slot;
        }
        this.append(node);
    }

    /**
     * Gives the shadow root its styles. They are shared: every instance of a
     * component adopts the same sheet. Where the browser cannot adopt sheets,
     * each instance gets its own `<style>` instead.
     */
    #applyStyles(fragment: DocumentFragment): void {
        const { styles } = this.constructor as typeof ShadowWebComponent;
        const texts = (typeof styles === 'string' ? [styles] : styles).filter(
            Boolean
        );
        if (texts.length === 0) return;

        if (canAdoptStyleSheets()) {
            this.#shadow.adoptedStyleSheets = texts.map(sharedSheet);
            return;
        }

        fragment.prepend(
            ...texts.map((text) => {
                const style = document.createElement('style');
                style.textContent = text;
                return style;
            })
        );
    }
}

export { ShadowWebComponent };
