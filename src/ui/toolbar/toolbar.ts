import './toolbar.css';
import * as ToolbarConstants from './toolbar.constants';
import { TOOLBAR_ORIENTATIONS } from './toolbar.types';
import type { ToolbarElements, ToolbarOrientation } from './toolbar.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

const css = ToolbarConstants.CSS_CLASSES;

/**
 * Toolbar component: a bar of controls, usually buttons (APG pattern:
 * Toolbar). It does not position itself: place it with CSS or add it to a
 * container such as the map shell.
 *
 * ```html
 * <toolbar-component label="Map tools" orientation="horizontal">
 *     <button-component icon="fa-solid fa-house" title="Home"></button-component>
 *     <button-component icon="fa-solid fa-ruler" title="Measure"></button-component>
 * </toolbar-component>
 * ```
 *
 * - `orientation` attribute: `vertical` (default) or `horizontal`. Items
 *   follow the DOM order: to show them the other way round, list them in that
 *   order.
 * - `label` attribute: the accessible name of the toolbar.
 * - Children of the host are the items. `addContent()` appends one.
 * - The toolbar is a single tab stop. Arrow keys (along the orientation),
 *   Home and End move between the items. Each item contributes its first
 *   enabled control (button, link or form field), so give each item one.
 *
 * An item knows nothing about the toolbar: whoever builds the toolbar listens
 * to the items and decides what they do.
 *
 * CSS variables on the host: `--toolbar-item-size`, `--toolbar-background`,
 * `--toolbar-border-color`, `--toolbar-radius`, `--toolbar-shadow` and
 * `--toolbar-z-index`.
 */
class Toolbar extends WebComponent<ToolbarElements> {
    static readonly tagName: string = ToolbarConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the toolbar follows: `orientation` and `label`. */
    static get observedAttributes(): string[] {
        return [...ToolbarConstants.OBSERVED_ATTRIBUTES];
    }

    /** The item that was focused last: the one the Tab key goes to. */
    #current: HTMLElement | null = null;

    /** The direction of the bar: `vertical` (default) or `horizontal`. */
    get orientation(): ToolbarOrientation {
        const value = this.getAttribute('orientation');
        return (
            TOOLBAR_ORIENTATIONS.find((option) => option === value) ??
            TOOLBAR_ORIENTATIONS[0]
        );
    }

    set orientation(value: ToolbarOrientation) {
        this.setAttribute('orientation', value);
    }

    /** Accessible name of the toolbar. */
    get label(): string {
        return this.getAttribute('label') ?? '';
    }

    set label(value: string) {
        this.setAttribute('label', value);
    }

    /** Syncs the ARIA attributes and starts managing the keyboard. */
    afterRender(): void {
        this.#syncAria();
        this.#syncTabStops();

        this.addEventListener('focusin', this.#onFocusIn);
        this.addEventListener('keydown', this.#onKeyDown);

        // Items are added, hidden or disabled after the toolbar renders, and
        // each one changes which control is the tab stop.
        new MutationObserver(() => this.#syncTabStops()).observe(
            this.elems.items,
            {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['disabled', 'hidden'],
            }
        );
    }

    /**
     * Every attribute it observes is synced the same way. It does nothing
     * before the toolbar is rendered.
     *
     * @param _name - The attribute that changed (not used).
     * @param oldValue - What it was, or `null` if it was not there.
     * @param newValue - What it is, or `null` if it was taken off.
     */
    attributeChangedCallback(
        _name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;
        this.#syncAria();
    }

    /** @returns The markup: the element with the `toolbar` role, which holds the items. */
    html(): string {
        return `<div class="${css.items}" role="toolbar" data-elem="items" data-slot></div>`;
    }

    /** `aria-orientation` and the accessible name go on the element with the role. */
    #syncAria(): void {
        const { items } = this.elems;
        items.setAttribute('aria-orientation', this.orientation);
        if (this.label) items.setAttribute('aria-label', this.label);
        else items.removeAttribute('aria-label');
    }

    /** @returns The control each visible item offers to the keyboard. */
    #controls(): HTMLElement[] {
        const controls: HTMLElement[] = [];
        for (const item of this.elems.items.children) {
            if ((item as HTMLElement).hidden) continue;
            const control = this.#controlOf(item as HTMLElement);
            if (control) controls.push(control);
        }
        return controls;
    }

    /**
     * The control of an item, or `null` when it has none that is enabled: the
     * item is, or holds, a native control.
     *
     * @param item - The item.
     * @returns The control, or `null`.
     */
    #controlOf(item: HTMLElement): HTMLElement | null {
        return item.matches(ToolbarConstants.FOCUSABLE_SELECTOR)
            ? item
            : item.querySelector<HTMLElement>(
                  ToolbarConstants.FOCUSABLE_SELECTOR
              );
    }

    /**
     * Roving tabindex: only one control is reachable with Tab, the rest only
     * with the arrow keys. It is the last one focused, or the first.
     */
    #syncTabStops(): void {
        const controls = this.#controls();
        const active =
            this.#current && controls.includes(this.#current)
                ? this.#current
                : controls[0];

        for (const control of controls) {
            control.tabIndex = control === active ? 0 : -1;
        }
    }

    /**
     * The control that gets the focus is the tab stop from then on.
     *
     * @param event - The `focusin`.
     */
    #onFocusIn = (event: FocusEvent): void => {
        const target = event.target as HTMLElement;
        if (!this.#controls().includes(target)) return;

        this.#current = target;
        this.#syncTabStops();
    };

    /**
     * The arrows of the orientation, Home and End move the focus through the
     * controls. A text field keeps the arrows for its own cursor.
     *
     * @param event - The key.
     */
    #onKeyDown = (event: KeyboardEvent): void => {
        if (
            event.defaultPrevented ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey
        ) {
            return;
        }

        // A text field keeps the arrows for its own cursor.
        const target = event.target as HTMLElement;
        if (target.matches?.(ToolbarConstants.ARROW_KEYS_OWNERS_SELECTOR)) {
            return;
        }

        const controls = this.#controls();
        const index = controls.indexOf(target);
        if (index === -1) return;

        const to = this.#indexAfterKey(event.key, index, controls.length);
        if (to === null) return;

        event.preventDefault();
        controls[to].focus();
    };

    /**
     * The control the key goes to, from the one at `index` of `count`: the
     * arrows of the orientation wrap around, Home and End go to the ends.
     * `null` for a key the toolbar does not use.
     *
     * @param key - The key.
     * @param index - The position of the control that has the focus.
     * @param count - How many controls there are.
     * @returns The position of the control to focus, or `null`.
     */
    #indexAfterKey(key: string, index: number, count: number): number | null {
        const [previous, next] =
            this.orientation === 'vertical'
                ? ['ArrowUp', 'ArrowDown']
                : ['ArrowLeft', 'ArrowRight'];

        switch (key) {
            case next:
                return (index + 1) % count;
            case previous:
                return (index - 1 + count) % count;
            case 'Home':
                return 0;
            case 'End':
                return count - 1;
            default:
                return null;
        }
    }
}

/** Registers the toolbar as a custom element. */
customElements.define(Toolbar.tagName, Toolbar);

export { Toolbar };
