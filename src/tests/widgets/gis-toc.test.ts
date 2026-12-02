// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Badge } from '@/ui/badges';
import type { Switch } from '@/ui/switch';
import { GisToc } from '@/widgets/gisToc/gis-toc';
import type {
    GisTocGroup,
    GisTocItem,
    GisTocLayer,
    GisTocVisibleChangeDetail,
} from '@/widgets/gisToc';

/** A layer on its own, a group of two layers (one off) and a layer that is disabled. */
const layers = (): GisTocItem[] => [
    { id: 'boundaries', label: 'Boundaries' },
    {
        id: 'transport',
        label: 'Transport',
        children: [
            { id: 'roads', label: 'Roads' },
            { id: 'rail', label: 'Railways', visible: false },
        ],
    },
    { id: 'water', label: 'Water', disabled: true },
];

const create = (items: GisTocItem[] = layers()): GisToc => {
    const toc = new GisToc();
    toc.items = items;
    return document.body.appendChild(toc);
};

/** The `<li>` of an item. */
const li = (toc: GisToc, id: string): HTMLElement => {
    const found = toc.querySelector<HTMLElement>(`li[data-id="${id}"]`);
    if (!found) throw new Error(`No row for ${id}`);
    return found;
};

const switchOf = (toc: GisToc, id: string): Switch => {
    const found = li(toc, id).querySelector<Switch>('switch-component');
    if (!found) throw new Error(`No switch for ${id}`);
    return found;
};

/** The ids of the rows, in the order of the page. */
const rowsOf = (toc: GisToc): string[] =>
    [...toc.querySelectorAll<HTMLElement>('li[data-id]')].map(
        (each) => each.dataset.id as string
    );

/** Listens to an event and returns what it hears. */
const listen = <T>(
    toc: GisToc,
    name: string
): ReturnType<typeof vi.fn<(detail: T) => void>> => {
    const heard = vi.fn<(detail: T) => void>();
    toc.addEventListener(name, (event) =>
        heard((event as CustomEvent<T>).detail)
    );
    return heard;
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('GisToc', () => {
    describe('render', () => {
        it('has a nested list, and nothing else', () => {
            const toc = create();

            expect(toc.classList.contains('gis-toc-component')).toBe(true);
            expect(toc.elems.list.localName).toBe('nested-list-component');
            expect(toc.children).toHaveLength(1);
        });

        it('shows a layer as a switch with its label', () => {
            const toc = create();

            expect(switchOf(toc, 'boundaries').text).toBe('Boundaries');
            expect(switchOf(toc, 'roads').text).toBe('Roads');
            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'roads',
                'rail',
                'water',
            ]);
        });

        it('has a layer on unless it says it is not, and enabled unless it says it is not', () => {
            const toc = create();

            expect(switchOf(toc, 'boundaries').checked).toBe(true);
            expect(switchOf(toc, 'rail').checked).toBe(false);
            expect(switchOf(toc, 'boundaries').disabled).toBe(false);
            expect(switchOf(toc, 'water').disabled).toBe(true);
        });

        it('does not repeat the label of a layer: the switch has it', () => {
            const toc = create();

            expect(
                li(toc, 'boundaries').querySelector('.nested-list__label')
            ).toBeNull();
            expect(li(toc, 'boundaries').textContent).toContain('Boundaries');
        });

        it('draws the icon of a layer before its switch, hidden from assistive technology', () => {
            const toc = create([
                { id: 'roads', label: 'Roads', icon: 'fa-solid fa-road' },
            ]);

            const row = li(toc, 'roads').querySelector<HTMLElement>(
                '.gis-toc__row'
            );
            const icon = row?.firstElementChild as HTMLElement;

            expect(icon.localName).toBe('i');
            expect(icon.classList.contains('fa-road')).toBe(true);
            expect(icon.classList.contains('gis-toc__icon')).toBe(true);
            expect(icon.getAttribute('aria-hidden')).toBe('true');
            expect(icon.nextElementSibling).toBe(switchOf(toc, 'roads'));
        });

        it('draws no icon for a layer that has none, nor for a group', () => {
            const toc = create([
                { id: 'water', label: 'Water' },
                {
                    id: 'transport',
                    label: 'Transport',
                    children: [{ id: 'roads', label: 'Roads' }],
                },
            ]);

            expect(toc.querySelector('.gis-toc__icon')).toBeNull();
        });

        it('shows a group as a button with its label, and no switch', () => {
            const toc = create();

            const button = li(toc, 'transport').querySelector('button');
            expect(button?.textContent?.trim()).toBe('Transport');
            expect(
                li(toc, 'transport').querySelector(
                    ':scope > .nested-list__header switch-component'
                )
            ).toBeNull();
        });

        it('opens a group unless it says it does not start open', () => {
            const toc = create([
                {
                    id: 'open',
                    label: 'Open',
                    children: [{ id: 'a', label: 'A' }],
                },
                {
                    id: 'closed',
                    label: 'Closed',
                    expanded: false,
                    children: [{ id: 'b', label: 'B' }],
                },
            ]);

            expect(toc.elems.list.expandedIds).toEqual(['open']);
        });

        it('draws the items it was given before it was connected', () => {
            const toc = new GisToc();
            toc.items = layers();
            expect(toc.rendered).toBe(false);

            document.body.append(toc);

            expect(rowsOf(toc)).toHaveLength(5);
            expect(toc.elems.list.expandedIds).toEqual(['transport']);
        });

        it('opens the groups that are open at the start even if it is given the items twice before it renders', () => {
            const toc = new GisToc();
            toc.items = layers();
            toc.items = layers();

            document.body.append(toc);

            expect(toc.elems.list.expandedIds).toEqual(['transport']);
        });

        it('draws the items it is given later, instead of the old ones', () => {
            const toc = create();

            toc.items = [{ id: 'parks', label: 'Parks' }];

            expect(rowsOf(toc)).toEqual(['parks']);
        });

        it('keeps a group as the user left it when it is given the items again, and opens a new one', () => {
            const toc = create();
            toc.elems.list.collapse('transport');

            toc.items = [
                ...layers(),
                {
                    id: 'parks',
                    label: 'Parks',
                    children: [{ id: 'park', label: 'Park' }],
                },
            ];

            expect(toc.elems.list.expandedIds).toEqual(['parks']);
        });

        it('opens a group that comes back after it was gone: it is new again', () => {
            const toc = create();

            toc.items = [{ id: 'water', label: 'Water' }];
            toc.items = layers();

            expect(toc.elems.list.expandedIds).toEqual(['transport']);
        });

        it('cannot be used to move a layer or a group: it has no handle, no buttons and no way to drag', () => {
            const toc = create();

            expect(toc.querySelector('.gis-toc__controls')).toBeNull();
            expect(toc.querySelector('.gis-toc__handle')).toBeNull();
            expect(toc.querySelector('.gis-toc__move')).toBeNull();
            // The only buttons are the one of the group, which opens it.
            expect(toc.querySelectorAll('button-component')).toHaveLength(1);
        });
    });

    describe('items', () => {
        it('gives back what it was given before it renders', () => {
            const given = layers();
            const toc = new GisToc();

            toc.items = given;

            expect(toc.items).toBe(given);
        });

        it('says what it is now: what is on and off, what is disabled, what is open', () => {
            const toc = create();

            expect(toc.items).toEqual([
                {
                    id: 'boundaries',
                    label: 'Boundaries',
                    visible: true,
                    disabled: false,
                },
                {
                    id: 'transport',
                    label: 'Transport',
                    expanded: true,
                    children: [
                        {
                            id: 'roads',
                            label: 'Roads',
                            visible: true,
                            disabled: false,
                        },
                        {
                            id: 'rail',
                            label: 'Railways',
                            visible: false,
                            disabled: false,
                        },
                    ],
                },
                { id: 'water', label: 'Water', visible: true, disabled: true },
            ]);
        });

        it('keeps the icon of a layer, and says nothing of one that has none', () => {
            const toc = create([
                { id: 'roads', label: 'Roads', icon: 'fa-solid fa-road' },
                { id: 'water', label: 'Water' },
            ]);

            expect(toc.items).toEqual([
                {
                    id: 'roads',
                    label: 'Roads',
                    visible: true,
                    disabled: false,
                    icon: 'fa-solid fa-road',
                },
                { id: 'water', label: 'Water', visible: true, disabled: false },
            ]);
        });

        it('follows what the user does', () => {
            const toc = create();

            switchOf(toc, 'roads').elems.control.click();
            toc.elems.list.collapse('transport');

            expect(toc.items.map(({ id }) => id)).toEqual([
                'boundaries',
                'transport',
                'water',
            ]);
            expect(toc.items[1]).toMatchObject({
                expanded: false,
                children: [{ id: 'roads', visible: false }, { id: 'rail' }],
            });
        });

        it('does not change what it was given', () => {
            const given = layers();
            const copy = structuredClone(given);
            const toc = create(given);

            switchOf(toc, 'roads').elems.control.click();

            expect(given).toEqual(copy);
        });
    });

    describe('visibility', () => {
        it('dispatches a bubbling visiblechange when the user turns a layer off and on', () => {
            const toc = create();
            const heard = listen<GisTocVisibleChangeDetail>(
                toc,
                'visiblechange'
            );
            const onBody = vi.fn();
            document.body.addEventListener('visiblechange', onBody, {
                once: true,
            });

            switchOf(toc, 'roads').elems.control.click();
            switchOf(toc, 'roads').elems.control.click();

            expect(heard.mock.calls).toEqual([
                [{ id: 'roads', visible: false }],
                [{ id: 'roads', visible: true }],
            ]);
            expect(onBody).toHaveBeenCalledTimes(1);
        });

        it('says which layer it was', () => {
            const toc = create();
            const heard = listen<GisTocVisibleChangeDetail>(
                toc,
                'visiblechange'
            );

            switchOf(toc, 'rail').elems.control.click();

            expect(heard).toHaveBeenCalledWith({ id: 'rail', visible: true });
        });

        it('turns a layer on or off for the page, with no event', () => {
            const toc = create();
            const heard = listen<GisTocVisibleChangeDetail>(
                toc,
                'visiblechange'
            );

            toc.setVisible('roads', false);
            toc.setVisible('rail', true);

            expect(switchOf(toc, 'roads').checked).toBe(false);
            expect(switchOf(toc, 'rail').checked).toBe(true);
            expect(heard).not.toHaveBeenCalled();
        });

        it('remembers what the page says, for a toc that is read afterwards', () => {
            const toc = create();

            toc.setVisible('roads', false);

            expect(toc.items).toMatchObject([
                {},
                { children: [{ id: 'roads', visible: false }, {}] },
                {},
            ]);
        });

        it('ignores a group, and an id that is not an item', () => {
            const toc = create();

            toc.setVisible('transport', false);
            toc.setVisible('nothing', false);
            toc.setDisabled('transport', true);
            toc.setDisabled('nothing', true);

            expect(toc.items).toMatchObject([
                { visible: true },
                { expanded: true },
                { visible: true },
            ]);
        });

        it('applies what the page says before the toc renders', () => {
            const toc = new GisToc();
            toc.items = layers();
            toc.setVisible('roads', false);
            toc.setDisabled('boundaries', true);

            document.body.append(toc);

            expect(switchOf(toc, 'roads').checked).toBe(false);
            expect(switchOf(toc, 'boundaries').disabled).toBe(true);
        });

        it('lets the page disable and enable a layer, with no event', () => {
            const toc = create();
            const heard = listen<GisTocVisibleChangeDetail>(
                toc,
                'visiblechange'
            );

            toc.setDisabled('roads', true);
            expect(switchOf(toc, 'roads').disabled).toBe(true);

            toc.setDisabled('water', false);
            expect(switchOf(toc, 'water').disabled).toBe(false);
            expect(heard).not.toHaveBeenCalled();
        });

        it('does not let the user turn a disabled layer on or off', () => {
            const toc = create();
            const heard = listen<GisTocVisibleChangeDetail>(
                toc,
                'visiblechange'
            );

            switchOf(toc, 'water').elems.control.click();

            expect(heard).not.toHaveBeenCalled();
            expect(switchOf(toc, 'water').checked).toBe(true);
        });
    });

    describe('badges', () => {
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

        /** The badges of a layer, in the order of the page. */
        const badgesOf = (toc: GisToc, id: string): HTMLElement[] => [
            ...li(toc, id).querySelectorAll<HTMLElement>('.badges__badge'),
        ];

        /** The box that holds them. */
        const boxOf = (toc: GisToc, id: string): HTMLElement =>
            li(toc, id).querySelector<HTMLElement>('.badges-component')!;

        it('draws the badges of a layer after its switch, in the order they are given', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [filtered, failed],
                },
            ]);

            const badges = badgesOf(toc, 'roads');
            expect(badges).toHaveLength(2);
            expect(badges[0].classList.contains('fa-filter')).toBe(true);
            expect(
                badges[1].classList.contains('fa-triangle-exclamation')
            ).toBe(true);
            expect(boxOf(toc, 'roads').previousElementSibling).toBe(
                switchOf(toc, 'roads')
            );
        });

        it('names each badge for assistive technology, with its own words', () => {
            const toc = create([
                { id: 'roads', label: 'Roads', badges: [filtered] },
            ]);

            const [badge] = badgesOf(toc, 'roads');
            expect(badge.getAttribute('role')).toBe('img');
            expect(badge.getAttribute('aria-label')).toBe('Filtered');
            expect(badge.title).toBe('Filtered');
        });

        it('gives a badge the colour of its tone, and none to a badge with no tone', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [
                        filtered,
                        failed,
                        {
                            id: 'plain',
                            icon: 'fa-solid fa-star',
                            label: 'Plain',
                        },
                    ],
                },
            ]);

            const [info, error, plain] = badgesOf(toc, 'roads');
            expect(info.classList.contains('badges__badge--info')).toBe(true);
            expect(error.classList.contains('badges__badge--error')).toBe(true);
            expect(plain.className).toBe('fa-solid fa-star badges__badge');
        });

        it('has the box hidden in a layer with no badges, and none in a group', () => {
            const toc = create();

            expect(boxOf(toc, 'boundaries').childElementCount).toBe(0);
            expect(
                li(toc, 'transport').querySelector(
                    ':scope > .nested-list__header .badges-component'
                )
            ).toBeNull();
        });

        it('adds a badge with setBadge, after the ones the layer has', () => {
            const toc = create([
                { id: 'roads', label: 'Roads', badges: [filtered] },
            ]);

            toc.setBadge('roads', failed);

            expect(badgesOf(toc, 'roads').map((badge) => badge.title)).toEqual([
                'Filtered',
                'Could not load',
            ]);
            expect(boxOf(toc, 'roads').childElementCount).toBeGreaterThan(0);
        });

        it('shows the first badge of a layer that had none', () => {
            const toc = create();

            toc.setBadge('roads', filtered);

            expect(boxOf(toc, 'roads').childElementCount).toBeGreaterThan(0);
            expect(badgesOf(toc, 'roads')).toHaveLength(1);
        });

        it('replaces the badge that has the same id, where it was', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [filtered, failed],
                },
            ]);

            toc.setBadge('roads', { ...filtered, label: 'Filtered by date' });

            expect(badgesOf(toc, 'roads').map((badge) => badge.title)).toEqual([
                'Filtered by date',
                'Could not load',
            ]);
        });

        it('takes a badge off with removeBadge, and hides the box when none is left', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [filtered, failed],
                },
            ]);

            toc.removeBadge('roads', 'filtered');
            expect(badgesOf(toc, 'roads').map((badge) => badge.title)).toEqual([
                'Could not load',
            ]);

            toc.removeBadge('roads', 'failed');
            expect(badgesOf(toc, 'roads')).toHaveLength(0);
            expect(boxOf(toc, 'roads').childElementCount).toBe(0);
        });

        it('ignores a group, an id that is not a layer and a badge the layer does not have', () => {
            const toc = create([
                { id: 'roads', label: 'Roads', badges: [filtered] },
                { id: 'water', label: 'Water', children: [] },
            ]);

            expect(() => toc.setBadge('water', filtered)).not.toThrow();
            expect(() => toc.setBadge('nothing', filtered)).not.toThrow();
            expect(() => toc.removeBadge('water', 'filtered')).not.toThrow();
            expect(() => toc.removeBadge('roads', 'nothing')).not.toThrow();
            expect(badgesOf(toc, 'roads')).toHaveLength(1);
        });

        it('dispatches nothing when the page changes the badges', () => {
            const toc = create();
            const heard = vi.fn();
            toc.addEventListener('visiblechange', heard);

            toc.setBadge('roads', filtered);
            toc.removeBadge('roads', 'filtered');

            expect(heard).not.toHaveBeenCalled();
        });

        it('has the badges in the items, as copies, and only for the layers that have them', () => {
            const toc = create();
            toc.setBadge('roads', filtered);

            const [, transport] = toc.items as GisTocGroup[];
            const [roads, rail] = transport.children as GisTocLayer[];
            expect(roads.badges).toEqual([filtered]);
            expect(roads.badges?.[0]).not.toBe(filtered);
            expect('badges' in rail).toBe(false);
        });

        it('does not change the badges it was given, nor the ones it gives back', () => {
            const given = [{ ...filtered }];
            const toc = create([
                { id: 'roads', label: 'Roads', badges: given },
            ]);

            given[0].label = 'Changed';
            (toc.items[0] as GisTocLayer).badges![0].label = 'Changed too';

            expect(badgesOf(toc, 'roads')[0].title).toBe('Filtered');
        });

        it('draws a badge that is clickable as a button, named for assistive technology', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [{ ...filtered, clickable: true }],
                },
            ]);

            const [badge] = badgesOf(toc, 'roads');
            expect(badge.localName).toBe('button-component');
            expect(badge.querySelector('button')).not.toBeNull();
            expect(badge.getAttribute('aria-label')).toBe('Filtered');
            expect(badge.title).toBe('Filtered');
            expect(badge.getAttribute('role')).toBeNull();
            expect(badge.classList.contains('badges__badge--info')).toBe(true);
        });

        it('draws the icon of a button badge as decoration, hidden from assistive technology', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [{ ...filtered, clickable: true }],
                },
            ]);

            const [badge] = badgesOf(toc, 'roads');
            const icon = badge.querySelector('i')!;
            expect(icon.classList.contains('fa-filter')).toBe(true);
            expect(icon.closest('[aria-hidden="true"]')).not.toBeNull();
        });

        it('draws a badge that is not clickable as an image, not a button', () => {
            const toc = create([
                { id: 'roads', label: 'Roads', badges: [filtered] },
            ]);

            const [badge] = badgesOf(toc, 'roads');
            expect(badge.localName).toBe('i');
            expect(badge.getAttribute('role')).toBe('img');
        });

        it('dispatches badgeclick with the layer and the badge when a badge is pressed', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [failed, { ...filtered, clickable: true }],
                },
            ]);
            const heard = vi.fn();
            document.body.addEventListener('badgeclick', heard);

            badgesOf(toc, 'roads')[1].click();

            expect(heard).toHaveBeenCalledTimes(1);
            const { detail } = heard.mock.calls[0][0] as CustomEvent;
            expect(detail).toEqual({ id: 'roads', badgeId: 'filtered' });
        });

        it('dispatches nothing when a badge that is not clickable is pressed', () => {
            const toc = create([
                { id: 'roads', label: 'Roads', badges: [failed] },
            ]);
            const heard = vi.fn();
            toc.addEventListener('badgeclick', heard);

            badgesOf(toc, 'roads')[0].click();

            expect(heard).not.toHaveBeenCalled();
        });

        it('does not turn the layer on or off when its badge is pressed', () => {
            const toc = create([
                {
                    id: 'roads',
                    label: 'Roads',
                    badges: [{ ...filtered, clickable: true }],
                },
            ]);
            const heard = vi.fn();
            toc.addEventListener('visiblechange', heard);

            badgesOf(toc, 'roads')[0].click();

            expect(heard).not.toHaveBeenCalled();
            expect(switchOf(toc, 'roads').checked).toBe(true);
        });

        it('adds a clickable badge with setBadge, and keeps `clickable` in the items', () => {
            const toc = create();

            toc.setBadge('roads', { ...filtered, clickable: true });

            expect(badgesOf(toc, 'roads')[0].localName).toBe(
                'button-component'
            );
            const [, transport] = toc.items as GisTocGroup[];
            const [roads] = transport.children as GisTocLayer[];
            expect(roads.badges?.[0].clickable).toBe(true);
        });

        it('keeps the badges when the items are given again', () => {
            const toc = create();
            toc.setBadge('roads', filtered);

            toc.items = toc.items;

            expect(badgesOf(toc, 'roads')).toHaveLength(1);
            expect(badgesOf(toc, 'boundaries')).toHaveLength(0);
        });
    });
});
