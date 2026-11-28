import './popup.css';
import * as PopupConstants from './popup.constants';
import type { PopupElements, PopupOpenChangeDetail } from './popup.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { DragButton } from '@/ui/buttons';
import { Panel } from '@/ui/panel/panel';

const css = PopupConstants.CSS_CLASSES;

/**
 * Popup component: a panel that opens next to a point of the screen, such as
 * where the user clicked. It holds a `Panel` (header, close button, content)
 * and only adds the position: `showAt()` opens it and keeps it inside the
 * viewport, or inside its `boundary`. It is `position: absolute`: it lives in
 * what it is added to, so add it to the map shell's `manual` container (or a
 * `position: relative` box) and it moves with the map when the page scrolls,
 * instead of staying on the screen. `showAt()` takes client coordinates and
 * works out where that is for the element the popup is in.
 *
 * It holds a panel instead of extending `Panel`: it is not one for the code
 * that looks for panels (a toolbar closing the others, say), and the panel's
 * styles hang off its own root class, which an extending class would lose.
 *
 * ```typescript
 * const popup = new Popup();
 * popup.label = 'Clicked point';
 * popup.content = details;
 * shell.addContent(popup);
 * popup.showAt(event.clientX, event.clientY);
 * ```
 *
 * - `label`, `open` and `closable` attributes: as in `Panel`, which they are
 *   passed to.
 * - `boundary` property: an element the popup stays inside, such as the map it
 *   floats over. `showAt()` uses it instead of the viewport, so a click near the
 *   edge of a map that is smaller than the window does not put the popup outside
 *   the map.
 * - `movable` attribute: adds a handle to the header, beside the close
 *   button, that moves the popup with the pointer or the arrow keys. It stays
 *   inside the element it was added to. `showAt()` puts it back where it says,
 *   forgetting where it was dragged to.
 * - Children of the host go into the panel when it renders. `content`
 *   replaces the panel content and `addContent()` appends to it.
 * - Every change of state dispatches a bubbling `openchange` event from the
 *   popup, with `{ open }` as detail.
 *
 * CSS variables on the host: `--popup-min-width`, `--popup-max-width` and
 * `--popup-z-index`. The panel variables (`--panel-width`,
 * `--panel-background`, ...) reach the panel inside.
 */
class Popup extends WebComponent<PopupElements> {
    static readonly tagName: string = PopupConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...PopupConstants.OBSERVED_ATTRIBUTES];
    }

    /** Children the host had before it rendered, for the panel to take. */
    #initialChildren: Node[] = [];

    /** The handle in the header; only exists while the popup is movable. */
    #dragHandle: DragButton | null = null;

    /**
     * The element `showAt()` keeps the popup inside. Without one, it is the
     * viewport.
     */
    boundary: HTMLElement | null = null;

    /** Whether the popup is open. */
    get open(): boolean {
        return this.hasAttribute('open');
    }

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

    /** Whether the user can close it. See `Panel.closable`. */
    get closable(): boolean {
        return this.getAttribute('closable') !== 'false';
    }

    set closable(value: boolean) {
        this.setAttribute('closable', String(value));
    }

    /** Whether the header has a handle to move the popup. */
    get movable(): boolean {
        return this.hasAttribute('movable');
    }

    set movable(value: boolean) {
        this.toggleAttribute('movable', value);
    }

    /** Replaces the popup content. */
    set content(value: HTMLElement) {
        this.whenRendered(() => (this.elems.panel.content = value));
    }

    /** Appends `node` to the popup content. */
    override addContent(node: Node): void {
        this.whenRendered(() => this.elems.panel.addContent(node));
    }

    /** Opens it when closed, closes it when open. */
    toggle(): void {
        this.open = !this.open;
    }

    /**
     * Opens the popup next to a point of the viewport (client coordinates,
     * like `MouseEvent.clientX` and `clientY`). The popup appears to the right
     * of and below the point; where there is no room it goes to the other
     * side, and it never leaves the `boundary` (the viewport by default).
     */
    showAt(x: number, y: number): void {
        this.open = true;
        // Forget where it was dragged to: the point is where it goes now.
        this.style.translate = '';

        // With `left` and `top` at 0 the popup is at the corner of the element
        // it is positioned against: where the numbers it needs are counted from.
        this.style.left = '0px';
        this.style.top = '0px';
        const {
            left: originLeft,
            top: originTop,
            width,
            height,
        } = this.getBoundingClientRect();

        const padding = PopupConstants.VIEWPORT_PADDING;
        const bounds = this.#bounds();

        let left = x;
        if (left + width + padding > bounds.right) left -= width + padding;
        let top = y;
        if (top + height + padding > bounds.bottom) top -= height + padding;

        // The minimum goes last: when the popup does not fit at all, its
        // top-left corner (the header and the close button) stays visible.
        const maxLeft = bounds.right - width - padding;
        const maxTop = bounds.bottom - height - padding;
        const clientLeft = Math.max(
            bounds.left + padding,
            Math.min(left, maxLeft)
        );
        const clientTop = Math.max(bounds.top + padding, Math.min(top, maxTop));

        this.style.left = `${clientLeft - originLeft}px`;
        this.style.top = `${clientTop - originTop}px`;
    }

    /** The area the popup stays inside, in viewport coordinates. */
    #bounds(): { left: number; top: number; right: number; bottom: number } {
        const { left, top, right, bottom } =
            this.boundary?.getBoundingClientRect() ?? {
                left: 0,
                top: 0,
                right: window.innerWidth,
                bottom: window.innerHeight,
            };
        return { left, top, right, bottom };
    }

    /** Keeps the host children aside: the panel takes them in `afterRender`. */
    beforeRender(): void {
        this.#initialChildren = Array.from(this.childNodes);
        this.replaceChildren();
    }

    afterRender(): void {
        const { panel } = this.elems;

        // The popup is what consumers know: its event replaces the panel's.
        // When the user closes the panel, the popup follows and announces it.
        panel.addEventListener(PopupConstants.OPEN_CHANGE_EVENT, (event) => {
            event.stopPropagation();
            this.open = (
                event as CustomEvent<PopupOpenChangeDetail>
            ).detail.open;
        });

        this.#syncPanel();
        for (const child of this.#initialChildren) panel.addContent(child);
        this.#initialChildren = [];
    }

    attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue) return;

        if (name === 'open') {
            const open = newValue !== null;
            // Changing the attribute value is not a change of state.
            if (open === (oldValue !== null)) return;

            if (this.rendered) this.elems.panel.open = open;
            this.dispatchEvent(
                new CustomEvent<PopupOpenChangeDetail>(
                    PopupConstants.OPEN_CHANGE_EVENT,
                    { detail: { open }, bubbles: true }
                )
            );
        } else if (this.rendered) {
            this.#syncPanel();
        }
    }

    html(): string {
        return `<${Panel.tagName} class="${css.panel}" data-elem="panel"></${Panel.tagName}>`;
    }

    /** Passes the attributes the panel shares with the popup. */
    #syncPanel(): void {
        const { panel } = this.elems;
        panel.label = this.label;
        panel.closable = this.closable;
        panel.open = this.open;
        this.#syncDragHandle();
    }

    /** Adds or removes the handle, as `movable` says. */
    #syncDragHandle(): void {
        if (this.movable === (this.#dragHandle !== null)) return;

        if (!this.movable) {
            this.#dragHandle?.remove();
            this.#dragHandle = null;
            return;
        }

        const handle = new DragButton();
        handle.icon = PopupConstants.DRAG_HANDLE.icon;
        handle.title = PopupConstants.DRAG_HANDLE.title;
        handle.target = `.${css.root}`;
        this.elems.panel.addContent(handle, 'actions');
        this.#dragHandle = handle;
    }
}

/** Registers the popup as a custom element. */
customElements.define(Popup.tagName, Popup);

export { Popup };
