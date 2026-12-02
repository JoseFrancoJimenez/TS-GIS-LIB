// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Badges } from '@/ui/badges/badges';
import type { Badge, BadgeClickDetail } from '@/ui/badges';

const filtered: Badge = {
    id: 'filtered',
    icon: 'fa-solid fa-filter',
    label: 'Filtered',
    tone: 'info',
};

const failed: Badge = {
    id: 'failed',
    icon: 'fa-solid fa-triangle-exclamation',
    label: 'Could not load',
    tone: 'error',
};

const create = (badges: Badge[] = []): Badges => {
    const element = new Badges();
    element.items = badges;
    return document.body.appendChild(element);
};

/** The badges, in the order of the page. */
const drawn = (element: Badges): HTMLElement[] => [
    ...element.querySelectorAll<HTMLElement>('.badges__badge'),
];

afterEach(() => {
    document.body.replaceChildren();
});

describe('Badges', () => {
    describe('what it draws', () => {
        it('draws a badge for each one it is given, in order', () => {
            const element = create([filtered, failed]);

            expect(drawn(element).map((badge) => badge.title)).toEqual([
                'Filtered',
                'Could not load',
            ]);
        });

        it('draws an image with the label as its name and its tooltip', () => {
            const [badge] = drawn(create([filtered]));

            expect(badge.localName).toBe('i');
            expect(badge.getAttribute('role')).toBe('img');
            expect(badge.getAttribute('aria-label')).toBe('Filtered');
            expect(badge.title).toBe('Filtered');
            expect(badge.classList.contains('fa-filter')).toBe(true);
        });

        it('gives a badge the class of its tone, and none to one with no tone', () => {
            const [info, error, plain] = drawn(
                create([
                    filtered,
                    failed,
                    { id: 'plain', icon: 'fa-solid fa-star', label: 'Plain' },
                ])
            );

            expect(info.classList.contains('badges__badge--info')).toBe(true);
            expect(error.classList.contains('badges__badge--error')).toBe(true);
            expect(plain.className).toBe('fa-solid fa-star badges__badge');
        });

        it('has nothing in it when it has no badges', () => {
            expect(create().childElementCount).toBe(0);
        });

        it('shows the badges it was given before it was in the page', () => {
            const element = new Badges();
            element.items = [filtered];

            document.body.append(element);

            expect(drawn(element)).toHaveLength(1);
        });
    });

    describe('a badge that is clickable', () => {
        const pressable: Badge = { ...filtered, clickable: true };

        it('is a button, with the label as its name', () => {
            const [badge] = drawn(create([pressable]));

            expect(badge.localName).toBe('button-component');
            expect(badge.querySelector('button')).not.toBeNull();
            expect(badge.getAttribute('aria-label')).toBe('Filtered');
            expect(badge.title).toBe('Filtered');
            expect(badge.getAttribute('role')).toBeNull();
            expect(badge.classList.contains('badges__badge--info')).toBe(true);
        });

        it('has its icon as decoration, hidden from assistive technology', () => {
            const [badge] = drawn(create([pressable]));

            const icon = badge.querySelector('i')!;
            expect(icon.classList.contains('fa-filter')).toBe(true);
            expect(icon.closest('[aria-hidden="true"]')).not.toBeNull();
        });

        it('dispatches badgeclick with the badge when it is pressed, and it bubbles', () => {
            const element = create([failed, pressable]);
            const heard = vi.fn();
            document.body.addEventListener('badgeclick', heard);

            drawn(element)[1].click();

            expect(heard).toHaveBeenCalledTimes(1);
            const { detail } = heard.mock
                .calls[0][0] as CustomEvent<BadgeClickDetail>;
            expect(detail).toEqual({ badgeId: 'filtered' });
        });

        it('dispatches nothing when a badge that is not clickable is pressed', () => {
            const element = create([failed]);
            const heard = vi.fn();
            element.addEventListener('badgeclick', heard);

            drawn(element)[0].click();

            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('changing the badges', () => {
        it('adds a badge with setBadge, after the ones it has', () => {
            const element = create([filtered]);

            element.setBadge(failed);

            expect(drawn(element).map((badge) => badge.title)).toEqual([
                'Filtered',
                'Could not load',
            ]);
        });

        it('adds the first badge of an empty one', () => {
            const element = create();

            element.setBadge(filtered);

            expect(drawn(element)).toHaveLength(1);
        });

        it('replaces the badge with the same id, where it was', () => {
            const element = create([filtered, failed]);

            element.setBadge({ ...filtered, label: 'Filtered by date' });

            expect(drawn(element).map((badge) => badge.title)).toEqual([
                'Filtered by date',
                'Could not load',
            ]);
        });

        it('takes a badge off with removeBadge, and has nothing left when the last goes', () => {
            const element = create([filtered, failed]);

            element.removeBadge('filtered');
            expect(drawn(element).map((badge) => badge.title)).toEqual([
                'Could not load',
            ]);

            element.removeBadge('failed');
            expect(element.childElementCount).toBe(0);
        });

        it('ignores a badge it does not have', () => {
            const element = create([filtered]);

            expect(() => element.removeBadge('nothing')).not.toThrow();
            expect(drawn(element)).toHaveLength(1);
        });

        it('changes them before it is in the page, and shows them when it is', () => {
            const element = new Badges();
            element.setBadge(filtered);
            element.setBadge(failed);
            element.removeBadge('filtered');

            document.body.append(element);

            expect(drawn(element).map((badge) => badge.title)).toEqual([
                'Could not load',
            ]);
        });

        it('dispatches nothing when the page changes them', () => {
            const element = create();
            const heard = vi.fn();
            element.addEventListener('badgeclick', heard);

            element.setBadge({ ...filtered, clickable: true });
            element.removeBadge('filtered');

            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('badges', () => {
        it('gives the badges as they are, as copies', () => {
            const element = create([filtered]);

            element.items[0].label = 'Changed';

            expect(element.items).toEqual([filtered]);
            expect(drawn(element)[0].title).toBe('Filtered');
        });

        it('keeps its own copy of what it is given', () => {
            const given = [{ ...filtered }];
            const element = create(given);

            given[0].label = 'Changed';

            expect(element.items[0].label).toBe('Filtered');
        });

        it('replaces the badges when it is given others', () => {
            const element = create([filtered]);

            element.items = [failed];

            expect(drawn(element).map((badge) => badge.title)).toEqual([
                'Could not load',
            ]);
        });
    });
});
