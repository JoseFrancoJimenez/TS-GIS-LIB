import * as HomeButtonConstants from './home-button.constants';
import type { LibMap } from '@/components/mapping';
import { Button } from '@/ui/buttons';

const { DEFAULTS, WARNINGS } = HomeButtonConstants;

/**
 * Home button: a button that sends the map back to its home view.
 *
 * It is a widget, not just a button: it acts on a map, so the page gives it
 * one with `map`, and a click calls `map.zoomToHome()`. Without a map a click
 * does nothing (in development it warns). The map is what the button acts on:
 * it never looks for one, or for the element that holds it.
 *
 * It is a `Button`, so `text`, `disabled` and the rest work as they do there.
 * It is meant to hold only an icon, and an icon-only button cannot be left
 * without its icon or its name: `icon` and `title` are a house and "Home"
 * unless the page sets them to something else (empty is not something else).
 * The defaults are what the getters return, no attribute is written: set the
 * `title` to translate it.
 */
class HomeButton extends Button {
    static readonly tagName: string = HomeButtonConstants.tagName;

    /** The map this button sends home. */
    #map: LibMap | null = null;

    /** @param map - The map to send home, or `null` for none: a click then warns, in development. */
    set map(map: LibMap | null) {
        this.#map = map;
    }

    /** The classes of the icon: a house unless the page sets another. */
    override get icon(): string {
        return super.icon || DEFAULTS.icon;
    }

    /** @param value - The classes of the icon. */
    override set icon(value: string) {
        super.icon = value;
    }

    /** The name of the button: "Home" unless the page sets another. */
    override get title(): string {
        return super.title || DEFAULTS.title;
    }

    /** @param value - The name of the button. */
    override set title(value: string) {
        super.title = value;
    }

    /** A click sends the map home. */
    afterRender(): void {
        super.afterRender();
        this.addEventListener('click', this.#onClick);
    }

    /** A click sends the map home, unless the button is disabled. */
    #onClick = (): void => {
        if (this.disabled) return;

        if (!this.#map) {
            if (import.meta.env.DEV) console.warn(WARNINGS.noMap);
            return;
        }
        this.#map.zoomToHome();
    };
}

/** Registers the home button as a custom element. */
customElements.define(HomeButton.tagName, HomeButton);

export { HomeButton };
