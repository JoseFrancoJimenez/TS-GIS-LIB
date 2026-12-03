import './popup.css';
import * as PopupConstants from './popup.constants';
import type { PopupElements, PopupOpenChangeDetail } from './popup.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Panel } from '@/ui/panel';

const css = PopupConstants.CSS_CLASSES;

/**
 * Where a box of `size` starts along one axis (in viewport coordinates) when it
 * opens at `point`: after the point, or before it when it would not fit after
 * it, and always inside `[start, end]` with `padding` to spare. The minimum
 * goes last: when the box does not fit at all, its start (the header and the
 * close button of a popup) stays visible.
 */
const fitInside = (
    point: number,
    size: number,
    [start, end]: [number, number],
    padding: number
): number => {
    let position = point;
    if (position + size + padding > end) position -= size + padding;
    return Math.max(start + padding, Math.min(position, end - size - padding));
};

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
 * - Children of the host go into the panel when it renders. `content`
 *   replaces the panel content and `addContent()` appends to it.
 * - Header actions: a child with `slot="actions"`, or `addContent(node,
 *   'actions')`, goes to the header, beside the close button, as in `Panel`.
 *   The popup does not move by itself: a `DragButton` there, with
 *   `target="popup-component"`, is the handle that moves it with the pointer or
 *   the arrow keys, inside the element the popup was added to. `showAt()` puts
 *   it back where it says, forgetting where it was dragged to.
 * - Every change of state dispatches a bubbling `openchange` event from the
 *   popup, with `{ open }` as detail.
 * - A click inside the popup stays in it: it does not bubble to what the popup
 *   is in. A page that opens the popup from a click on that element (a box, a
 *   map) does not take a click on the popup for a new point, and does not have
 *   to check it. (Other events, such as `pointerdown`, do bubble.)
 *
 * CSS variables on the host: `--popup-min-width`, `--popup-max-width` and
 * `--popup-z-index`. The panel variables (`--panel-width`,
 * `--panel-background`, ...) reach the panel inside.
 */
class Popup extends WebComponent<PopupElements> {
    static readonly tagName: string = PopupConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the popup follows: `open`, `label` and `closable`. */
    static get observedAttributes(): string[] {
        return [...PopupConstants.OBSERVED_ATTRIBUTES];
    }

    /** Children the host had before it rendered, for the panel to take. */
    #initialChildren: Node[] = [];

    /**
     * The element `showAt()` keeps the popup inside. Without one, it is the
     * viewport.
     */
    boundary: HTMLElement | null = null;

    /** Whether the popup is open. */
    get open(): boolean {
        return this.hasAttribute('open');
    }

    /** @param value - `true` to open the popup; `openchange` says it changed. */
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

    /**
     * Replaces the popup content.
     *
     * @param value - The new content.
     */
    set content(value: HTMLElement) {
        this.whenRendered(() => (this.elems.panel.content = value));
    }

    /**
     * Appends `node` to the popup content, or to the header actions with the
     * `actions` slot: the panel's slots are the popup's.
     *
     * @param node - What to add.
     * @param slot - The slot it goes in; the content by default.
     */
    override addContent(node: Node, slot = ''): void {
        this.whenRendered(() => this.elems.panel.addContent(node, slot));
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
     *
     * @param x - The horizontal position of the point, in client coordinates.
     * @param y - The vertical position of the point, in client coordinates.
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
        const clientLeft = fitInside(
            x,
            width,
            [bounds.left, bounds.right],
            padding
        );
        const clientTop = fitInside(
            y,
            height,
            [bounds.top, bounds.bottom],
            padding
        );

        this.style.left = `${clientLeft - originLeft}px`;
        this.style.top = `${clientTop - originTop}px`;
    }

    /** @returns The area the popup stays inside, in viewport coordinates. */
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

    /** Wires the panel, gives it what the host has, and the children go in. */
    afterRender(): void {
        const { panel } = this.elems;

        // The popup is what consumers know: its event replaces the panel's.
        panel.addEventListener(
            PopupConstants.OPEN_CHANGE_EVENT,
            this.#onPanelOpenChange
        );
        this.addEventListener('click', this.#onClick);

        this.#syncPanel();
        // Each child goes to the slot it asks for, as the base component does.
        for (const child of this.#initialChildren) {
            const slot =
                child instanceof Element
                    ? (child.getAttribute('slot') ?? '')
                    : '';
            panel.addContent(child, slot);
        }
        this.#initialChildren = [];
    }

    /**
     * `open` opens or closes the panel and says so with `openchange`; the
     * other attributes are passed to the panel.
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

    /** @returns The markup: the popup is a `Panel` and adds only the position, the panel holds the content. */
    html(): string {
        return `<${Panel.tagName} class="${css.panel}" data-elem="panel"></${Panel.tagName}>`;
    }

    /** Passes the attributes the panel shares with the popup. */
    #syncPanel(): void {
        const { panel } = this.elems;
        panel.label = this.label;
        panel.closable = this.closable;
        panel.open = this.open;
    }

    /**
     * The user closed the panel: the popup follows, and announces it.
     *
     * @param event - The `openchange` of the panel.
     */
    #onPanelOpenChange = (event: Event): void => {
        event.stopPropagation();
        this.open = (event as CustomEvent<PopupOpenChangeDetail>).detail.open;
    };

    /**
     * A click on the popup is not a click on what the popup is in.
     *
     * @param event - The click.
     */
    #onClick = (event: Event): void => {
        event.stopPropagation();
    };
}

/** Registers the popup as a custom element. */
customElements.define(Popup.tagName, Popup);

export { Popup };
