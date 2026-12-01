import './badges.css';
import * as BadgesConstants from './badges.constants';
import type { Badge, BadgeClickDetail } from './badges.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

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
 * badges.badges = [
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
 * - `badges` property: the badges, in the order they are drawn. Read it, and it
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

    #badges: Badge[] = [];

    /** The badges, in the order they are drawn. */
    get badges(): Badge[] {
        return this.#badges.map((badge) => ({ ...badge }));
    }

    set badges(badges: readonly Badge[]) {
        this.#badges = badges.map((badge) => ({ ...badge }));
        this.#draw();
    }

    /** Adds a badge, or replaces the one with the same `id`, in its place. */
    setBadge(badge: Badge): void {
        const index = this.#badges.findIndex(({ id }) => id === badge.id);
        if (index === -1) this.#badges.push({ ...badge });
        else this.#badges[index] = { ...badge };
        this.#draw();
    }

    /** Takes a badge off. */
    removeBadge(badgeId: string): void {
        this.#badges = this.#badges.filter(({ id }) => id !== badgeId);
        this.#draw();
    }

    /** It has no template: the badges are its children, drawn in `afterRender()`. */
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

        this.replaceChildren(
            ...this.#badges.map((badge) => this.#build(badge))
        );
    }

    /** A badge: an image, or a button if it can be pressed. */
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

        // A button: the icon is decoration, and the button has the name.
        const button = document.createElement('button');
        button.type = 'button';
        button.className = [css.button, ...classes].filter(Boolean).join(' ');
        button.setAttribute('aria-label', label);
        button.title = label;
        button.addEventListener('click', () => this.#dispatchBadgeClick(id));

        const glyph = document.createElement('i');
        glyph.className = icon;
        glyph.setAttribute('aria-hidden', 'true');
        button.append(glyph);
        return button;
    }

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
