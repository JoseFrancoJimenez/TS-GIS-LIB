// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LibMap } from '@/components/mapping/map.types';
import { Button } from '@/ui/buttons';
import { HomeButton } from '@/widgets/homeButton';

/** A map that only knows how to go home: all the button asks of it. */
const createMap = () => {
    const zoomToHome = vi.fn();
    return { map: { zoomToHome } as unknown as LibMap, zoomToHome };
};

const create = (
    attrs: Record<string, string> = {},
    map: LibMap | null = null
): HomeButton => {
    const button = new HomeButton();
    for (const [name, value] of Object.entries(attrs)) {
        button.setAttribute(name, value);
    }
    button.map = map;
    return document.body.appendChild(button);
};

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
});

describe('HomeButton', () => {
    describe('what it is', () => {
        it('is a button, registered under its own tag', () => {
            const button = create();

            expect(button).toBeInstanceOf(Button);
            expect(button.localName).toBe('home-button-component');
            expect(button.elems.control.tagName).toBe('BUTTON');
        });

        it('has a house icon and the name "Home" when the page sets neither', () => {
            const button = create();

            expect(button.icon).toBe('fa-solid fa-house');
            expect(button.title).toBe('Home');
            expect(button.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-house'
            );
            expect(button.elems.control.getAttribute('aria-label')).toBe(
                'Home'
            );
            expect(button.elems.control.title).toBe('Home');
        });

        it('writes no attribute for its defaults', () => {
            const button = create();

            expect(button.hasAttribute('icon')).toBe(false);
            expect(button.hasAttribute('title')).toBe(false);
        });

        it('has them when the page sets them empty', () => {
            const button = create({ icon: '', title: '' });

            expect(button.icon).toBe('fa-solid fa-house');
            expect(button.title).toBe('Home');
            expect(button.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-house'
            );
            expect(button.elems.control.getAttribute('aria-label')).toBe(
                'Home'
            );
        });

        it('keeps the icon and the title the page set', () => {
            const button = create({
                icon: 'fa-solid fa-star',
                title: 'Accueil',
            });

            expect(button.icon).toBe('fa-solid fa-star');
            expect(button.title).toBe('Accueil');
            expect(button.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-star'
            );
            expect(button.elems.control.getAttribute('aria-label')).toBe(
                'Accueil'
            );
        });

        it('can change its title once it is on the page, to translate it', () => {
            const button = create();

            button.title = 'Accueil';

            expect(button.title).toBe('Accueil');
            expect(button.getAttribute('title')).toBe('Accueil');
            expect(button.elems.control.getAttribute('aria-label')).toBe(
                'Accueil'
            );
            expect(button.elems.control.title).toBe('Accueil');
        });

        it('can change its icon once it is on the page', () => {
            const button = create();

            button.icon = 'fa-solid fa-star';

            expect(button.icon).toBe('fa-solid fa-star');
            expect(button.getAttribute('icon')).toBe('fa-solid fa-star');
            expect(button.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-star'
            );
        });

        it('goes back to the house and "Home" when the page takes its own away', () => {
            const button = create({
                icon: 'fa-solid fa-star',
                title: 'Accueil',
            });

            button.removeAttribute('icon');
            button.removeAttribute('title');

            expect(button.icon).toBe('fa-solid fa-house');
            expect(button.title).toBe('Home');
            expect(button.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-house'
            );
            expect(button.elems.control.getAttribute('aria-label')).toBe(
                'Home'
            );
        });

        it('goes back to them when the page sets its own empty', () => {
            const button = create({
                icon: 'fa-solid fa-star',
                title: 'Accueil',
            });

            button.icon = '';
            button.title = '';

            expect(button.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-house'
            );
            expect(button.elems.control.getAttribute('aria-label')).toBe(
                'Home'
            );
        });

        it('has no map until the page gives it one', () => {
            expect(create().map).toBeNull();
        });
    });

    describe('sending the map home', () => {
        it('calls zoomToHome of its map on a click', () => {
            const { map, zoomToHome } = createMap();
            const button = create({}, map);

            button.elems.control.click();

            expect(zoomToHome).toHaveBeenCalledTimes(1);
        });

        it('does it on every click', () => {
            const { map, zoomToHome } = createMap();
            const button = create({}, map);

            button.elems.control.click();
            button.elems.control.click();
            button.elems.control.click();

            expect(zoomToHome).toHaveBeenCalledTimes(3);
        });

        it('uses the map it has when the click happens, not the one it had', () => {
            const first = createMap();
            const second = createMap();
            const button = create({}, first.map);

            button.map = second.map;
            button.elems.control.click();

            expect(first.zoomToHome).not.toHaveBeenCalled();
            expect(second.zoomToHome).toHaveBeenCalledTimes(1);
        });

        it('takes the map after it is on the page', () => {
            const { map, zoomToHome } = createMap();
            const button = create();

            button.map = map;
            button.elems.control.click();

            expect(zoomToHome).toHaveBeenCalledTimes(1);
        });

        it('does it once per click after it is moved in the DOM', () => {
            const { map, zoomToHome } = createMap();
            const button = create({}, map);
            const other = document.body.appendChild(
                document.createElement('div')
            );

            other.append(button);
            button.elems.control.click();

            expect(zoomToHome).toHaveBeenCalledTimes(1);
        });

        it('does nothing while it is disabled', () => {
            const { map, zoomToHome } = createMap();
            const button = create({ disabled: '' }, map);

            button.elems.control.click();
            button.click();

            expect(zoomToHome).not.toHaveBeenCalled();
        });

        it('goes back to work when it is enabled again', () => {
            const { map, zoomToHome } = createMap();
            const button = create({ disabled: '' }, map);

            button.disabled = false;
            button.elems.control.click();

            expect(zoomToHome).toHaveBeenCalledTimes(1);
        });
    });

    describe('without a map', () => {
        it('does nothing on a click, and says so in development', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const button = create();

            expect(() => button.elems.control.click()).not.toThrow();

            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0]?.[0]).toContain('"map"');
        });

        it('does not warn in production', () => {
            vi.stubEnv('DEV', false);
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const button = create();

            button.elems.control.click();

            expect(warn).not.toHaveBeenCalled();
        });

        it('does not warn when it is disabled: the click does nothing anyway', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const button = create({ disabled: '' });

            button.click();

            expect(warn).not.toHaveBeenCalled();
        });

        it('stops warning once it has a map', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { map } = createMap();
            const button = create();

            button.map = map;
            button.elems.control.click();

            expect(warn).not.toHaveBeenCalled();
        });

        it('does nothing when the page takes its map away', () => {
            vi.spyOn(console, 'warn').mockImplementation(() => {});
            const { map, zoomToHome } = createMap();
            const button = create({}, map);

            button.map = null;
            button.elems.control.click();

            expect(zoomToHome).not.toHaveBeenCalled();
        });
    });
});
