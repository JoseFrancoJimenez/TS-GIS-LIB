import './badges.css';
import * as BadgesConstants from './badges.constants';
import type { Badge, BadgeClickDetail } from './badges.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';

const css = BadgesConstants.CSS_CLASSES;

/**
 * Badges component: a row of small marks that say something about what it is
 * next to, such as a layer that is filtered or that failed to load. Each one is
 * an icon with a name (`{ id, icon, label, tone? }`) and the page decides what to
 * mark with it, and says it in its own words: the badges do not know what any of
 * them means. It is for the lists that have a row for each thing (the table of
 * contents, the legend), which put one in each row.
 *
 * ```typescript
 * const badges = new Badges();
 * badges.items = [
 *     { id: 'filtered', icon: 'fa-solid fa-filter', label: 'Filtered', tone: 'info' },
 * ];
 * badges.setBadge({
 *     id: 'failed',
 *     icon: 'fa-solid fa-triangle-exclamation',
 *     label: 'Could not load',
 *     tone: 'error',
 * });
 * badges.removeBadge('filtered');
 * ```
 *
 * - `items` property: the badges, in the order they are drawn. Read it, and it
 *   has the badges as they are now, as new objects.
 * - `setBadge(badge)` adds a badge, or replaces the one that has the same `id`,
 *   where it was; `removeBadge(id)` takes it off. They dispatch nothing.
 * - Each badge is an image with the `label` as its name and its tooltip. A badge
 *   with `clickable: true` is a button instead, with the same name, which the user
 *   can press (and reach with the keyboard).
 * - `badgeclick` event (bubbles): the user pressed a badge that is clickable,
 *   `{ badgeId }` as detail. The badges do nothing else: what pressing it means is
 *   up to the page. A list that has a row for each thing says which row it was.
 * - A `tone` (`info`, `warning` or `error`) gives the icon a colour. It needs
 *   Font Awesome, as the panel's close button does.
 *
 * It has no size when it has no badges. CSS variables, on the host or on
 * anything above it: `--badge-color` (a badge with no tone, by default the colour
 * of the text, a little dimmed), `--badge-info-color`, `--badge-warning-color`
 * and `--badge-error-color`.
 */
class Badges extends WebComponent {
    static readonly tagName: string = BadgesConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    #items: Badge[] = [];

    /** The badges, in the order they are drawn. */
    get items(): Badge[] {
        return this.#items.map((badge) => ({ ...badge }));
    }

    /** @param badges - The badges, in the order they are drawn. */
    set items(badges: readonly Badge[]) {
        this.#items = badges.map((badge) => ({ ...badge }));
        this.#draw();
    }

    /**
     * Adds a badge, or replaces the one with the same `id`, in its place.
     *
     * @param badge - The badge.
     */
    setBadge(badge: Badge): void {
        const index = this.#items.findIndex(({ id }) => id === badge.id);
        if (index === -1) this.#items.push({ ...badge });
        else this.#items[index] = { ...badge };
        this.#draw();
    }

    /**
     * Takes a badge off. Nothing happens if there is no such badge.
     *
     * @param badgeId - The `id` of the badge.
     */
    removeBadge(badgeId: string): void {
        this.#items = this.#items.filter(({ id }) => id !== badgeId);
        this.#draw();
    }

    /** @returns Nothing: it has no template, the badges are its children, drawn in `afterRender()`. */
    override html(): string {
        return '';
    }

    /** Draws the badges there are. Before the first render there is nowhere to. */
    afterRender(): void {
        this.#draw();
    }

    /** Draws the badges again. */
    #draw(): void {
        if (!this.rendered) return;

        this.replaceChildren(...this.#items.map((badge) => this.#build(badge)));
    }

    /**
     * A badge: an image, or a button if it can be pressed.
     *
     * @param badge - The badge.
     * @returns The element that shows it.
     */
    #build({ id, icon, label, tone, clickable }: Badge): HTMLElement {
        const classes = [css.badge, tone && `${css.badge}--${tone}`];

        if (!clickable) {
            const image = document.createElement('i');
            image.className = [icon, ...classes].filter(Boolean).join(' ');
            image.setAttribute('role', 'img');
            image.setAttribute('aria-label', label);
            image.title = label;
            return image;
        }

        // A `Button`: it hides its icon, and the label is its name.
        const button = new Button().configure({
            className: [css.button, ...classes].filter(Boolean).join(' '),
            icon,
            title: label,
        });
        button.setAttribute('aria-label', label);
        button.addEventListener('click', () => this.#dispatchBadgeClick(id));
        return button;
    }

    /**
     * Tells the page that a badge was pressed, with `badgeclick`.
     *
     * @param badgeId - The `id` of the badge.
     */
    #dispatchBadgeClick(badgeId: string): void {
        this.dispatchEvent(
            new CustomEvent<BadgeClickDetail>(
                BadgesConstants.BADGE_CLICK_EVENT,
                { detail: { badgeId }, bubbles: true }
            )
        );
    }
}

/** Registers the badges as a custom element. */
customElements.define(Badges.tagName, Badges);

export { Badges };
