import './pill.css';
import * as PillConstants from './pill.constants';
import type { PillElements, PillExpandedChangeDetail } from './pill.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { generateId } from '@/utils/core';

const css = PillConstants.CSS_CLASSES;

/**
 * Pill component: a box that collapses into a small round button and expands
 * back. It is for what should stay in reach and out of the way: a notice, a
 * list of problems. It does not position itself: place it with CSS or add it to
 * a container such as the map shell.
 *
 * ```html
 * <pill-component
 *     text="Data accuracy"
 *     expand-label="Show the data accuracy notice"
 *     collapse-label="Hide the data accuracy notice"
 *     expanded
 * >
 *     <p>Locations and coverage areas may not be exact.</p>
 * </pill-component>
 * ```
 *
 * - Children of the host are the content. Any element will do; if it needs a
 *   role (`note`, `region`), it brings its own.
 * - `expanded` attribute: the state. Collapsed (without it) only the pill, a
 *   button with `text`, is shown; expanded, the content and a button that
 *   collapses it. Every change of state, whoever makes it, dispatches a
 *   bubbling `expandedchange` event with `{ expanded }` as detail.
 * - `text` attribute: what the pill says.
 * - `expand-label` and `collapse-label` attributes: the accessible names of
 *   the two buttons, since a screen reader user does not see the layout. The
 *   pill is named by its `text` unless `expand-label` says otherwise (a name
 *   that contains `text` is best). Defaults: "Expand" (only when there is no
 *   `text`) and "Collapse".
 * - Both buttons are `Button` components, with `aria-expanded` and
 *   `aria-controls` (which point to the content) that the button forwards to
 *   its inner `<button>`. The collapse button's × is a Font Awesome icon, as in
 *   the panel's close button, so the page needs Font Awesome.
 * - Focus: when the state changes and the button that had the focus goes away,
 *   the focus goes to the other one (the pill after collapsing, the collapse
 *   button after expanding). A change made by the page while the focus is
 *   somewhere else does not move it.
 *
 * To hide the whole pill, for example when there is nothing to show, set
 * `hidden` on it: whoever uses the pill decides that. It does not take that
 * decision, nor keep any rule of its own about when to expand.
 *
 * To keep a pill inside the map it floats over, place it with `position:
 * absolute` against the map (a corner of the map shell) and set
 * `--pill-max-width: stretch` and `--pill-max-height: stretch`: the pill then
 * never grows past the room left from where it is to the edge of the map, a
 * taller content scrolls and the collapse button stays in view. (Browsers
 * without `stretch`, Firefox, set no limit.)
 *
 * CSS variables on the host: `--pill-background`, `--pill-color`,
 * `--pill-border-color`, `--pill-radius` and `--pill-padding` (of the box),
 * `--pill-max-width` and `--pill-max-height` (of the whole pill),
 * `--pill-shadow`, `--pill-font-size` and `--pill-toggle-background` (of the
 * pill; the box's background by default). The buttons' own variables
 * (`--button-component-*`) work on the host too.
 */
class Pill extends WebComponent<PillElements> {
    static readonly tagName: string = PillConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The attributes the pill follows: `expanded`, `text` and the two labels. */
    static get observedAttributes(): string[] {
        return [...PillConstants.OBSERVED_ATTRIBUTES];
    }

    /** Whether the content is shown. */
    get expanded(): boolean {
        return this.hasAttribute('expanded');
    }

    /** @param value - `true` to show the content; `expandedchange` says it changed. */
    set expanded(value: boolean) {
        this.toggleAttribute('expanded', value);
    }

    /** What the pill says. */
    get text(): string {
        return this.getAttribute('text') ?? '';
    }

    set text(value: string) {
        this.setAttribute('text', value);
    }

    /** Accessible name of the pill, when its `text` is not enough. */
    get expandLabel(): string {
        return this.getAttribute('expand-label') ?? '';
    }

    set expandLabel(value: string) {
        this.setAttribute('expand-label', value);
    }

    /** Accessible name of the button that collapses the content. */
    get collapseLabel(): string {
        return this.getAttribute('collapse-label') ?? '';
    }

    set collapseLabel(value: string) {
        this.setAttribute('collapse-label', value);
    }

    /** Fills the pill, and wires the two buttons. */
    afterRender(): void {
        const { collapse, pill } = this.elems;
        this.#syncLabels();
        this.#syncAria();

        collapse.addEventListener('click', this.#onCollapseClick);
        pill.addEventListener('click', this.#onPillClick);
    }

    /**
     * Announces the state the attributes change to, and syncs the texts.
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
            case 'expanded': {
                const expanded = newValue !== null;
                // Changing the attribute value is not a change of state.
                if (expanded === (oldValue !== null)) break;

                if (this.rendered) {
                    this.#keepFocus(expanded);
                    this.#syncAria();
                }
                this.dispatchEvent(
                    new CustomEvent<PillExpandedChangeDetail>(
                        PillConstants.EXPANDED_CHANGE_EVENT,
                        { detail: { expanded }, bubbles: true }
                    )
                );
                break;
            }

            default:
                if (this.rendered) this.#syncLabels();
        }
    }

    /**
     * The texts are set through the buttons' properties and attributes, never
     * parsed as HTML. The content has an id for the buttons to point to.
     *
     * @returns The markup: the content with its collapse button, and the pill.
     */
    html(): string {
        const contentId = generateId('pill-content');

        return `
            <div class="${css.content}" id="${contentId}" data-elem="content">
                <div class="${css.body}" data-elem="body" data-slot></div>
                <${Button.tagName} class="${css.collapse}" icon="${PillConstants.COLLAPSE_ICON}" aria-controls="${contentId}" data-elem="collapse"></${Button.tagName}>
            </div>
            <${Button.tagName} class="${css.toggle}" aria-controls="${contentId}" data-elem="pill"></${Button.tagName}>
        `;
    }

    /** The text of the pill and the names of the two buttons. */
    #syncLabels(): void {
        const { collapse, pill } = this.elems;

        pill.text = this.text;
        // The text names the pill unless the page gives it another name.
        const pillName =
            this.expandLabel ||
            (this.text ? '' : PillConstants.DEFAULTS.expandLabel);
        if (pillName) pill.setAttribute('aria-label', pillName);
        else pill.removeAttribute('aria-label');

        collapse.setAttribute(
            'aria-label',
            this.collapseLabel || PillConstants.DEFAULTS.collapseLabel
        );
    }

    /** Tells assistive technology the state: only one of the buttons is shown. */
    #syncAria(): void {
        const { collapse, pill } = this.elems;
        collapse.setAttribute('aria-expanded', String(this.expanded));
        pill.setAttribute('aria-expanded', String(this.expanded));
    }

    /**
     * Collapsing hides the button that has the focus (the one that collapses,
     * or something in the content), and so does expanding with the pill: give
     * the focus to the other button instead of losing it. Called as soon as the
     * attribute changes, when the focus has not moved yet. The element with the
     * focus is the `<button>` inside the `Button`, hence `contains()`.
     *
     * @param expanded - The state the pill is going to.
     */
    #keepFocus(expanded: boolean): void {
        const { content, collapse, pill } = this.elems;
        const { activeElement } = document;

        if (!expanded && content.contains(activeElement)) pill.focus();
        else if (expanded && pill.contains(activeElement)) collapse.focus();
    }

    /** The user pressed the button that collapses the content. */
    #onCollapseClick = (): void => {
        this.expanded = false;
    };

    /** The user pressed the pill: the content is shown. */
    #onPillClick = (): void => {
        this.expanded = true;
    };
}

/** Registers the pill as a custom element. */
customElements.define(Pill.tagName, Pill);

export { Pill };
