// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Badge } from '@/ui/badges';
import type { Button } from '@/ui/buttons';
import type { Switch } from '@/ui/switch';
import { Toc } from '@/widgets/toc/toc';
import type {
    TocGroup,
    TocItem,
    TocLayer,
    TocOrderChangeDetail,
    TocVisibleChangeDetail,
} from '@/widgets/toc';

/** A layer on its own, a group of two layers (one off) and a layer that is disabled. */
const layers = (): TocItem[] => [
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

const create = (items: TocItem[] = layers()): Toc => {
    const toc = new Toc();
    toc.items = items;
    return document.body.appendChild(toc);
};

/** The `<li>` of an item. */
const li = (toc: Toc, id: string): HTMLElement => {
    const found = toc.querySelector<HTMLElement>(`li[data-id="${id}"]`);
    if (!found) throw new Error(`No row for ${id}`);
    return found;
};

/** The group of controls of an item (the handle and the two buttons). */
const controlsOf = (toc: Toc, id: string): HTMLElement => {
    const found = li(toc, id).querySelector<HTMLElement>(
        ':scope > .nested-list__extras .toc__controls, :scope > .nested-list__header .toc__controls'
    );
    if (!found) throw new Error(`No controls for ${id}`);
    return found;
};

const handleOf = (toc: Toc, id: string): HTMLElement =>
    controlsOf(toc, id).querySelector<HTMLElement>(
        '.toc__handle'
    ) as HTMLElement;

const upOf = (toc: Toc, id: string): Button =>
    controlsOf(toc, id).querySelectorAll<Button>('button-component')[0];

const downOf = (toc: Toc, id: string): Button =>
    controlsOf(toc, id).querySelectorAll<Button>('button-component')[1];

const switchOf = (toc: Toc, id: string): Switch => {
    const found = li(toc, id).querySelector<Switch>('switch-component');
    if (!found) throw new Error(`No switch for ${id}`);
    return found;
};

/** The ids of the rows, in the order of the page. */
const rowsOf = (toc: Toc): string[] =>
    [...toc.querySelectorAll<HTMLElement>('li[data-id]')].map(
        (each) => each.dataset.id as string
    );

/** What a click on a button does: on the real `<button>`, which a disabled one ignores. */
const press = (button: Button): void => button.elems.control.click();

/** Listens to an event and returns what it hears. */
const listen = <T>(
    toc: Toc,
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

describe('Toc', () => {
    describe('render', () => {
        it('has a nested list and a hidden indicator', () => {
            const toc = create();

            expect(toc.classList.contains('toc-component')).toBe(true);
            expect(toc.elems.list.localName).toBe('nested-list-component');
            expect(toc.elems.indicator.hidden).toBe(true);
            expect(toc.elems.indicator.getAttribute('aria-hidden')).toBe(
                'true'
            );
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
                '.toc__row'
            );
            const icon = row?.firstElementChild as HTMLElement;

            expect(icon.localName).toBe('i');
            expect(icon.classList.contains('fa-road')).toBe(true);
            expect(icon.classList.contains('toc__icon')).toBe(true);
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

            expect(toc.querySelector('.toc__icon')).toBeNull();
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
            const toc = new Toc();
            toc.items = layers();
            expect(toc.rendered).toBe(false);

            document.body.append(toc);

            expect(rowsOf(toc)).toHaveLength(5);
            expect(toc.elems.list.expandedIds).toEqual(['transport']);
        });

        it('opens the groups that are open at the start even if it is given the items twice before it renders', () => {
            const toc = new Toc();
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

        it('has the handle, and the two buttons, of every layer and every group', () => {
            const toc = create();

            for (const id of ['boundaries', 'transport', 'roads', 'water']) {
                const controls = controlsOf(toc, id);
                expect(controls.getAttribute('role')).toBe('group');
                expect(controls.querySelector('.toc__handle')).not.toBeNull();
                expect(
                    controls.querySelectorAll('button-component')
                ).toHaveLength(2);
            }
        });

        it('names the controls of an item after it', () => {
            const toc = create();

            expect(controlsOf(toc, 'rail').getAttribute('aria-label')).toBe(
                'Railways'
            );
            expect(
                controlsOf(toc, 'transport').getAttribute('aria-label')
            ).toBe('Transport');
        });

        it('hides the handle from assistive technology, and leaves it out of the keyboard', () => {
            const toc = create();
            const handle = handleOf(toc, 'roads');

            expect(handle.getAttribute('aria-hidden')).toBe('true');
            expect(handle.hasAttribute('tabindex')).toBe(false);
            expect(handle.localName).toBe('span');
        });

        it('draws the buttons as icons, with their names as titles', () => {
            const toc = create();

            expect(upOf(toc, 'roads').icon).toBe('fa-solid fa-chevron-up');
            expect(downOf(toc, 'roads').icon).toBe('fa-solid fa-chevron-down');
            expect(upOf(toc, 'roads').title).toBe('Move up');
            expect(downOf(toc, 'roads').title).toBe('Move down');
        });
    });

    describe('texts', () => {
        it('has defaults for the names of the buttons', () => {
            const toc = new Toc();

            expect(toc.moveUpLabel).toBe('Move up');
            expect(toc.moveDownLabel).toBe('Move down');
        });

        it('takes them from the attributes, or the properties', () => {
            const toc = new Toc();
            toc.setAttribute('move-up-label', 'Subir');
            toc.moveDownLabel = 'Bajar';
            toc.items = layers();
            document.body.append(toc);

            expect(toc.moveUpLabel).toBe('Subir');
            expect(toc.getAttribute('move-down-label')).toBe('Bajar');
            expect(upOf(toc, 'roads').title).toBe('Subir');
            expect(downOf(toc, 'roads').title).toBe('Bajar');
        });

        it('changes the names of the buttons that are drawn when they change', () => {
            const toc = create();

            toc.moveUpLabel = 'Up';
            toc.moveDownLabel = 'Down';

            for (const id of ['boundaries', 'transport', 'roads', 'water']) {
                expect(upOf(toc, id).title).toBe('Up');
                expect(downOf(toc, id).title).toBe('Down');
            }
        });

        it('goes back to the default for an empty text: a button with no name is no use', () => {
            const toc = create();
            toc.moveUpLabel = 'Up';

            toc.moveUpLabel = '';

            expect(toc.moveUpLabel).toBe('Move up');
            expect(upOf(toc, 'roads').title).toBe('Move up');
        });
    });

    describe('items', () => {
        it('gives back what it was given before it renders', () => {
            const given = layers();
            const toc = new Toc();

            toc.items = given;

            expect(toc.items).toBe(given);
        });

        it('says what it is now: the order, what is on and off, what is disabled, what is open', () => {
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
            press(downOf(toc, 'boundaries'));

            const [first, second] = toc.items;
            expect(first.id).toBe('transport');
            expect(second).toMatchObject({ id: 'boundaries' });
            expect(first).toMatchObject({
                expanded: false,
                children: [{ id: 'roads', visible: false }, { id: 'rail' }],
            });
        });

        it('does not change what it was given', () => {
            const given = layers();
            const copy = structuredClone(given);
            const toc = create(given);

            press(downOf(toc, 'boundaries'));
            switchOf(toc, 'roads').elems.control.click();

            expect(given).toEqual(copy);
        });
    });

    describe('order', () => {
        it('has the ids of the layers, from the top, going through the groups', () => {
            expect(create().order).toEqual([
                'boundaries',
                'roads',
                'rail',
                'water',
            ]);
        });

        it('does not have the groups', () => {
            expect(create().order).not.toContain('transport');
        });

        it('is right before the toc renders', () => {
            const toc = new Toc();
            toc.items = layers();

            expect(toc.rendered).toBe(false);
            expect(toc.order).toEqual(['boundaries', 'roads', 'rail', 'water']);
        });

        it('is empty with no items', () => {
            expect(new Toc().order).toEqual([]);
            expect(create([]).order).toEqual([]);
        });

        it('follows the items that the toc is given', () => {
            const toc = create();

            toc.items = [
                { id: 'water', label: 'Water' },
                { id: 'boundaries', label: 'Boundaries' },
            ];

            expect(toc.order).toEqual(['water', 'boundaries']);
        });

        it('follows what the user moves', () => {
            const toc = create();

            press(downOf(toc, 'boundaries'));
            expect(toc.order).toEqual(['roads', 'rail', 'boundaries', 'water']);

            press(downOf(toc, 'roads'));
            expect(toc.order).toEqual(['rail', 'roads', 'boundaries', 'water']);
        });

        it('follows a group that is moved: its layers go with it', () => {
            const toc = create();

            press(downOf(toc, 'transport'));

            expect(toc.order).toEqual(['boundaries', 'water', 'roads', 'rail']);
        });

        it('is the order that orderchange says', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            press(downOf(toc, 'boundaries'));
            press(upOf(toc, 'rail'));

            for (const [detail] of heard.mock.calls) {
                expect(detail.order.length).toBe(4);
            }
            expect(heard.mock.calls[1][0].order).toEqual(toc.order);
        });

        it('is a copy: changing it does not change the toc', () => {
            const toc = create();

            toc.order.reverse();
            toc.order.push('nothing');

            expect(toc.order).toEqual(['boundaries', 'roads', 'rail', 'water']);
        });

        it('has the position of a layer in the stack, with indexOf', () => {
            const toc = create();

            expect(toc.order.indexOf('boundaries')).toBe(0);
            expect(toc.order.indexOf('water')).toBe(3);
            expect(toc.order.indexOf('nothing')).toBe(-1);
        });
    });

    describe('visibility', () => {
        it('dispatches a bubbling visiblechange when the user turns a layer off and on', () => {
            const toc = create();
            const heard = listen<TocVisibleChangeDetail>(toc, 'visiblechange');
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
            const heard = listen<TocVisibleChangeDetail>(toc, 'visiblechange');

            switchOf(toc, 'rail').elems.control.click();

            expect(heard).toHaveBeenCalledWith({ id: 'rail', visible: true });
        });

        it('turns a layer on or off for the page, with no event', () => {
            const toc = create();
            const heard = listen<TocVisibleChangeDetail>(toc, 'visiblechange');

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
            const toc = new Toc();
            toc.items = layers();
            toc.setVisible('roads', false);
            toc.setDisabled('boundaries', true);

            document.body.append(toc);

            expect(switchOf(toc, 'roads').checked).toBe(false);
            expect(switchOf(toc, 'boundaries').disabled).toBe(true);
        });

        it('lets the page disable and enable a layer, with no event', () => {
            const toc = create();
            const heard = listen<TocVisibleChangeDetail>(toc, 'visiblechange');

            toc.setDisabled('roads', true);
            expect(switchOf(toc, 'roads').disabled).toBe(true);

            toc.setDisabled('water', false);
            expect(switchOf(toc, 'water').disabled).toBe(false);
            expect(heard).not.toHaveBeenCalled();
        });

        it('does not let the user turn a disabled layer on or off', () => {
            const toc = create();
            const heard = listen<TocVisibleChangeDetail>(toc, 'visiblechange');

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
        const badgesOf = (toc: Toc, id: string): HTMLElement[] => [
            ...li(toc, id).querySelectorAll<HTMLElement>('.badges__badge'),
        ];

        /** The box that holds them. */
        const boxOf = (toc: Toc, id: string): HTMLElement =>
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
            toc.addEventListener('orderchange', heard);

            toc.setBadge('roads', filtered);
            toc.removeBadge('roads', 'filtered');

            expect(heard).not.toHaveBeenCalled();
        });

        it('has the badges in the items, as copies, and only for the layers that have them', () => {
            const toc = create();
            toc.setBadge('roads', filtered);

            const [, transport] = toc.items as TocGroup[];
            const [roads, rail] = transport.children as TocLayer[];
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
            (toc.items[0] as TocLayer).badges![0].label = 'Changed too';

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
            expect(badge.localName).toBe('button');
            expect(badge.getAttribute('type')).toBe('button');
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
            expect(icon.getAttribute('aria-hidden')).toBe('true');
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

            expect(badgesOf(toc, 'roads')[0].localName).toBe('button');
            const [, transport] = toc.items as TocGroup[];
            const [roads] = transport.children as TocLayer[];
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

    describe('the item that was moved', () => {
        /** The ids of the rows that are marked. */
        const marked = (toc: Toc): string[] =>
            [...toc.querySelectorAll<HTMLElement>('li.is-moved')].map(
                (row) => row.dataset.id as string
            );

        it('is marked when the user moves it with the buttons', () => {
            const toc = create();

            press(downOf(toc, 'boundaries'));

            expect(marked(toc)).toEqual(['boundaries']);
        });

        it('is marked where it went: the mark goes with the row', () => {
            const toc = create();

            press(downOf(toc, 'boundaries'));

            expect(rowsOf(toc)).toEqual([
                'transport',
                'roads',
                'rail',
                'boundaries',
                'water',
            ]);
            expect(li(toc, 'boundaries').classList.contains('is-moved')).toBe(
                true
            );
        });

        it('is the only one marked: moving another one takes the mark off the first', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            press(upOf(toc, 'water'));

            expect(marked(toc)).toEqual(['water']);
        });

        it('is the group, and not the items it holds, when a group is moved', () => {
            const toc = create();

            press(downOf(toc, 'transport'));

            expect(marked(toc)).toEqual(['transport']);
        });

        it('is not marked when it cannot move', () => {
            const toc = create();

            press(upOf(toc, 'boundaries'));

            expect(marked(toc)).toEqual([]);
        });

        it('is not marked when the page changes the toc', () => {
            const toc = create();

            toc.setVisible('roads', false);
            toc.setDisabled('water', true);
            toc.setBadge('roads', {
                id: 'filtered',
                icon: 'fa-solid fa-filter',
                label: 'Filtered',
            });

            expect(marked(toc)).toEqual([]);
        });

        it('is not marked when the user only turns a layer on or off', () => {
            const toc = create();

            switchOf(toc, 'roads').elems.control.click();

            expect(marked(toc)).toEqual([]);
        });

        it('loses the mark when the user presses anywhere else', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            document.body.dispatchEvent(
                new Event('pointerdown', { bubbles: true })
            );

            expect(marked(toc)).toEqual([]);
        });

        it('loses the mark when the user presses something of the toc that does not move an item', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            switchOf(toc, 'roads').elems.control.dispatchEvent(
                new Event('pointerdown', { bubbles: true })
            );

            expect(marked(toc)).toEqual([]);
        });

        it('loses the mark even if what is pressed stops the event', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));
            const other = document.body.appendChild(
                document.createElement('div')
            );
            other.addEventListener('pointerdown', (event) =>
                event.stopPropagation()
            );

            other.dispatchEvent(new Event('pointerdown', { bubbles: true }));

            expect(marked(toc)).toEqual([]);
        });

        it('keeps the mark when the user presses a button that moves an item', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            upOf(toc, 'water').elems.control.dispatchEvent(
                new Event('pointerdown', { bubbles: true })
            );

            expect(marked(toc)).toEqual(['boundaries']);
        });

        it('keeps the mark when the user presses the handle of an item', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            handleOf(toc, 'water').dispatchEvent(
                new Event('pointerdown', { bubbles: true })
            );

            expect(marked(toc)).toEqual(['boundaries']);
        });

        it('marks the next item that is moved after the mark ended', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));
            document.body.dispatchEvent(
                new Event('pointerdown', { bubbles: true })
            );

            press(upOf(toc, 'water'));

            expect(marked(toc)).toEqual(['water']);
        });

        it('stops listening, and has no mark, when the toc leaves the page', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            toc.remove();

            expect(marked(toc)).toEqual([]);
            expect(() =>
                document.body.dispatchEvent(
                    new Event('pointerdown', { bubbles: true })
                )
            ).not.toThrow();
        });

        it('loses the mark when the page gives the toc its items again', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            toc.items = toc.items;

            expect(marked(toc)).toEqual([]);
        });

        it('does not change what the toc gives back, nor the order', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));

            expect(toc.order).toEqual(['roads', 'rail', 'boundaries', 'water']);
            expect(toc.items.map((item) => item.id)).toEqual([
                'transport',
                'boundaries',
                'water',
            ]);
        });
    });

    describe('the buttons that move an item', () => {
        const states = (toc: Toc, id: string): [boolean, boolean] => [
            upOf(toc, id).disabled,
            downOf(toc, id).disabled,
        ];

        it('cannot move the first of its siblings up, nor the last one down', () => {
            const toc = create();

            expect(states(toc, 'boundaries')).toEqual([true, false]);
            expect(states(toc, 'transport')).toEqual([false, false]);
            expect(states(toc, 'water')).toEqual([false, true]);
            expect(states(toc, 'roads')).toEqual([true, false]);
            expect(states(toc, 'rail')).toEqual([false, true]);
        });

        it('has the only item of a group with neither', () => {
            const toc = create([
                {
                    id: 'g',
                    label: 'G',
                    children: [{ id: 'only', label: 'Only' }],
                },
            ]);

            expect(states(toc, 'only')).toEqual([true, true]);
            expect(states(toc, 'g')).toEqual([true, true]);
        });

        it('moves an item down, and up, among its siblings', () => {
            const toc = create();

            press(downOf(toc, 'boundaries'));
            expect(rowsOf(toc)).toEqual([
                'transport',
                'roads',
                'rail',
                'boundaries',
                'water',
            ]);

            press(upOf(toc, 'boundaries'));
            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'roads',
                'rail',
                'water',
            ]);
        });

        it('moves an item inside its group, and not out of it', () => {
            const toc = create();

            press(downOf(toc, 'roads'));

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'rail',
                'roads',
                'water',
            ]);
            // It is the last of its group now: it does not go further down.
            expect(states(toc, 'roads')).toEqual([false, true]);
            press(downOf(toc, 'roads'));
            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'rail',
                'roads',
                'water',
            ]);
        });

        it('moves a group with the layers it holds', () => {
            const toc = create();

            press(downOf(toc, 'transport'));

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'water',
                'transport',
                'roads',
                'rail',
            ]);
        });

        it('keeps the buttons right after a move', () => {
            const toc = create();

            press(downOf(toc, 'boundaries'));
            press(downOf(toc, 'boundaries'));

            expect(states(toc, 'boundaries')).toEqual([false, true]);
            expect(states(toc, 'water')).toEqual([false, false]);
            expect(states(toc, 'transport')).toEqual([true, false]);
        });

        it('does nothing for a button that cannot be used', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            press(upOf(toc, 'boundaries'));
            press(downOf(toc, 'water'));

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)[0]).toBe('boundaries');
        });

        it('does nothing for a click that reaches a button that cannot be used', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // The host is not a form control: a click on it is not stopped.
            upOf(toc, 'boundaries').click();
            downOf(toc, 'water').click();

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'roads',
                'rail',
                'water',
            ]);
        });

        it('dispatches a bubbling orderchange with where the item is and the order of the layers', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');
            const onBody = vi.fn();
            document.body.addEventListener('orderchange', onBody, {
                once: true,
            });

            press(downOf(toc, 'boundaries'));

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                id: 'boundaries',
                parentId: null,
                index: 1,
                order: ['roads', 'rail', 'boundaries', 'water'],
            });
            expect(onBody).toHaveBeenCalledTimes(1);
        });

        it('says the group an item is in, and its position there', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            press(upOf(toc, 'rail'));

            expect(heard).toHaveBeenCalledWith({
                id: 'rail',
                parentId: 'transport',
                index: 0,
                order: ['boundaries', 'rail', 'roads', 'water'],
            });
        });

        it('has the layers in the order, and not the groups', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            press(downOf(toc, 'transport'));

            expect(heard.mock.calls[0][0].order).toEqual([
                'boundaries',
                'water',
                'roads',
                'rail',
            ]);
        });

        it('keeps the rows and the state of what they hold: it does not draw again', () => {
            const toc = create();
            toc.setVisible('boundaries', false);
            const toggle = switchOf(toc, 'boundaries');

            press(downOf(toc, 'boundaries'));

            expect(switchOf(toc, 'boundaries')).toBe(toggle);
            expect(toggle.checked).toBe(false);
        });

        it('keeps the focus on the button that was pressed', () => {
            const toc = create();
            const button = downOf(toc, 'boundaries');
            button.focus();

            press(button);

            expect(document.activeElement).toBe(button.elems.control);
        });

        it('gives the focus to the other button when the one that was pressed cannot be used any more', () => {
            const toc = create();
            press(downOf(toc, 'boundaries'));
            const down = downOf(toc, 'boundaries');
            down.focus();
            expect(document.activeElement).toBe(down.elems.control);

            // Boundaries is the last of the top but one: this is the last move.
            press(down);
            press(downOf(toc, 'boundaries'));

            expect(downOf(toc, 'boundaries').disabled).toBe(true);
            expect(document.activeElement).toBe(
                upOf(toc, 'boundaries').elems.control
            );
        });
    });

    describe('dragging', () => {
        const ROW = 30;

        const box = (top: number, height: number): DOMRect =>
            ({
                top,
                bottom: top + height,
                left: 10,
                right: 210,
                width: 200,
                height,
                x: 10,
                y: top,
                toJSON: () => ({}),
            }) as DOMRect;

        /** A row that is not on the screen has no box at all (all zeros). */
        const NONE = {
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            width: 0,
            height: 0,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        } as DOMRect;

        /**
         * jsdom does not lay anything out: every item gets a box, 30 high, one
         * under the other, in the order of the page. The line of a group is its
         * own 30, and its block (the `<li>`) goes down to the last item it
         * holds that is on the screen. What is in a group that is closed has no
         * box, as it would not have one.
         */
        const layout = (toc: Toc): void => {
            const items = [...toc.querySelectorAll<HTMLElement>('li[data-id]')];
            const hidden = (item: HTMLElement): boolean =>
                item.parentElement?.closest('ul[hidden]') != null;
            const tops = new Map<HTMLElement, number>();

            let top = 0;
            for (const item of items) {
                if (hidden(item)) continue;
                tops.set(item, top);
                top += ROW;
            }

            for (const item of items) {
                const own = tops.get(item);
                const line = toc.elems.list.rowOf(
                    item.dataset.id as string
                ) as HTMLElement;
                if (own === undefined) {
                    line.getBoundingClientRect = () => NONE;
                    item.getBoundingClientRect = () => NONE;
                    continue;
                }

                const inside = items.filter(
                    (other) => other !== item && item.contains(other)
                );
                const bottom = Math.max(
                    own + ROW,
                    ...inside.map((other) => (tops.get(other) ?? -1) + ROW)
                );
                line.getBoundingClientRect = () => box(own, ROW);
                item.getBoundingClientRect = () => box(own, bottom - own);
            }

            toc.getBoundingClientRect = () =>
                ({
                    top: 0,
                    left: 0,
                    bottom: top,
                    right: 220,
                    width: 220,
                    height: top,
                }) as DOMRect;
        };

        const pointer = (type: string, y: number, button = 0): MouseEvent =>
            new MouseEvent(type, {
                bubbles: true,
                cancelable: true,
                clientY: y,
                button,
            });

        /** Presses the handle of an item, moves to each height, and (if told to) lets go. */
        const drag = (
            toc: Toc,
            id: string,
            heights: number[],
            release = true
        ): void => {
            layout(toc);
            handleOf(toc, id).dispatchEvent(pointer('pointerdown', heights[0]));
            for (const y of heights.slice(1)) {
                layout(toc);
                document.dispatchEvent(pointer('pointermove', y));
            }
            if (release) {
                layout(toc);
                document.dispatchEvent(
                    pointer('pointerup', heights[heights.length - 1])
                );
            }
        };

        // With the fixture, from the top: Boundaries 0-30, Transport 30-120
        // (its line 30-60, Roads 60-90, Railways 90-120) and Water 120-150.

        it('moves a layer to after another one, down the list', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Boundaries: down to the lower half of Water.
            drag(toc, 'boundaries', [15, 100, 145]);

            expect(rowsOf(toc)).toEqual([
                'transport',
                'roads',
                'rail',
                'water',
                'boundaries',
            ]);
            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                id: 'boundaries',
                parentId: null,
                index: 2,
                order: ['roads', 'rail', 'water', 'boundaries'],
            });
        });

        it('moves a layer to before another one, up the list', () => {
            const toc = create();

            // Water: up to the upper half of Boundaries.
            drag(toc, 'water', [135, 60, 5]);

            expect(rowsOf(toc)).toEqual([
                'water',
                'boundaries',
                'transport',
                'roads',
                'rail',
            ]);
        });

        it('marks the item that was dropped', () => {
            const toc = create();

            drag(toc, 'water', [135, 60, 5]);

            expect(li(toc, 'water').classList.contains('is-moved')).toBe(true);
            expect(toc.querySelectorAll('li.is-moved')).toHaveLength(1);
        });

        it('marks nothing when the item is dropped where it was', () => {
            const toc = create();

            drag(toc, 'water', [135, 135, 135]);

            expect(toc.querySelectorAll('li.is-moved')).toHaveLength(0);
        });

        it('moves a layer inside its group', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Roads: down to the lower half of Railways, which is in Transport too.
            drag(toc, 'roads', [75, 100, 115]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'rail',
                'roads',
                'water',
            ]);
            expect(heard).toHaveBeenCalledWith({
                id: 'roads',
                parentId: 'transport',
                index: 1,
                order: ['boundaries', 'rail', 'roads', 'water'],
            });
        });

        it('moves a group, with what it holds', () => {
            const toc = create();

            // Transport (30-120): down to the lower half of Water.
            drag(toc, 'transport', [45, 100, 145]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'water',
                'transport',
                'roads',
                'rail',
            ]);
        });

        it('does not take a layer out of its group', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Roads: up over Boundaries, which is not in its group.
            drag(toc, 'roads', [75, 40, 5]);

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'roads',
                'rail',
                'water',
            ]);
        });

        it('puts a layer at the end of its group, not of the list, when it is let go under the list', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Roads: down under Water, the last of everything.
            drag(toc, 'roads', [75, 300]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'rail',
                'roads',
                'water',
            ]);
            expect(heard.mock.calls[0][0]).toMatchObject({
                id: 'roads',
                parentId: 'transport',
                index: 1,
            });
        });

        it('does not put a layer in a group, over the line of the group', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Water: over the line of Transport, which is a sibling: before it.
            drag(toc, 'water', [135, 80, 50]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'water',
                'transport',
                'roads',
                'rail',
            ]);
            expect(heard.mock.calls[0][0]).toMatchObject({
                id: 'water',
                parentId: null,
                index: 1,
            });
        });

        it('does not put a layer in a group, over a layer of the group', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Water: over Railways. For Water that is Transport: after it, where it is.
            drag(toc, 'water', [135, 100]);

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'roads',
                'rail',
                'water',
            ]);
        });

        it('does nothing when it is let go where the item already is, and dispatches nothing', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Over its own row, and just next to it, in the half that is its place.
            drag(toc, 'boundaries', [15, 20]);
            drag(toc, 'boundaries', [15, 25]);

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)[0]).toBe('boundaries');
        });

        it('does nothing for a press that is not dragged', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            drag(toc, 'boundaries', [15]);

            expect(heard).not.toHaveBeenCalled();
        });

        it('drops where the pointer is let go, not where it was last moved', () => {
            const toc = create();

            // Over the upper half of Water, and let go on its lower half.
            drag(toc, 'boundaries', [15, 125], false);
            layout(toc);
            document.dispatchEvent(pointer('pointerup', 145));

            expect(rowsOf(toc)).toEqual([
                'transport',
                'roads',
                'rail',
                'water',
                'boundaries',
            ]);
        });

        it('is cancelled with Escape: nothing moves, and what comes after is ignored', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');
            drag(toc, 'boundaries', [15, 100, 145], false);

            document.dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: 'Escape',
                    bubbles: true,
                    cancelable: true,
                })
            );
            document.dispatchEvent(pointer('pointerup', 145));

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)[0]).toBe('boundaries');
            expect(toc.classList.contains('is-dragging')).toBe(false);
            expect(toc.elems.indicator.hidden).toBe(true);
        });

        it('keeps the page from doing what Escape does elsewhere while it cancels', () => {
            const toc = create();
            drag(toc, 'boundaries', [15, 100], false);
            const escape = new KeyboardEvent('keydown', {
                key: 'Escape',
                bubbles: true,
                cancelable: true,
            });

            document.dispatchEvent(escape);

            expect(escape.defaultPrevented).toBe(true);
        });

        it('is cancelled when the browser takes the pointer', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');
            drag(toc, 'boundaries', [15, 100, 145], false);

            document.dispatchEvent(pointer('pointercancel', 145));
            document.dispatchEvent(pointer('pointerup', 145));

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)[0]).toBe('boundaries');
        });

        it('ignores the other keys', () => {
            const toc = create();
            drag(toc, 'boundaries', [15, 100, 145], false);

            document.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'a', bubbles: true })
            );

            expect(toc.classList.contains('is-dragging')).toBe(true);
            document.dispatchEvent(pointer('pointerup', 145));
        });

        it('marks the item and the toc while it is dragged, and not after', () => {
            const toc = create();

            drag(toc, 'boundaries', [15, 100], false);
            expect(toc.classList.contains('is-dragging')).toBe(true);
            expect(li(toc, 'boundaries').classList.contains('is-dragged')).toBe(
                true
            );

            document.dispatchEvent(pointer('pointerup', 100));
            expect(toc.classList.contains('is-dragging')).toBe(false);
            expect(li(toc, 'boundaries').classList.contains('is-dragged')).toBe(
                false
            );
        });

        it('marks the whole row of a group that is dragged', () => {
            const toc = create();

            drag(toc, 'transport', [45, 100], false);

            expect(li(toc, 'transport').classList.contains('is-dragged')).toBe(
                true
            );
            document.dispatchEvent(pointer('pointerup', 100));
        });

        it('shows a line over the sibling it would go before, and under the one it would go after', () => {
            const toc = create();
            const { indicator } = toc.elems;

            // Water (120-150), upper half: before it. The toc is at 0.
            drag(toc, 'boundaries', [15, 125], false);
            expect(indicator.hidden).toBe(false);
            expect(indicator.style.top).toBe('120px');
            expect(indicator.style.left).toBe('10px');
            expect(indicator.style.width).toBe('200px');

            // Lower half: after it.
            layout(toc);
            document.dispatchEvent(pointer('pointermove', 145));
            expect(indicator.style.top).toBe('150px');

            document.dispatchEvent(pointer('pointerup', 145));
            expect(indicator.hidden).toBe(true);
        });

        it('shows the line under the whole block of a group that is a sibling', () => {
            const toc = create();
            const { indicator } = toc.elems;

            // Boundaries: over the lower half of Transport (30-120, with what it holds).
            drag(toc, 'boundaries', [15, 110], false);

            expect(indicator.style.top).toBe('120px');
            document.dispatchEvent(pointer('pointerup', 110));
        });

        it('shows the line under the last sibling of the group, for the end of it', () => {
            const toc = create();
            const { indicator } = toc.elems;

            // Boundaries: under everything. The last sibling is Water.
            drag(toc, 'boundaries', [15, 300], false);
            expect(indicator.hidden).toBe(false);
            expect(indicator.style.top).toBe('150px');
            document.dispatchEvent(pointer('pointercancel', 300));

            // Roads: under everything, but its group ends at Railways.
            drag(toc, 'roads', [75, 300], false);
            expect(indicator.hidden).toBe(false);
            expect(indicator.style.top).toBe('120px');
            document.dispatchEvent(pointer('pointercancel', 300));
        });

        it('places the line against the toc, not against the page', () => {
            const toc = create();
            layout(toc);
            const rect = toc.getBoundingClientRect();
            toc.getBoundingClientRect = () =>
                ({ ...rect, top: 100, left: 40 }) as DOMRect;

            handleOf(toc, 'boundaries').dispatchEvent(
                pointer('pointerdown', 15)
            );
            // Over Water, which is at 120-150 (the toc does not move the rows here).
            document.dispatchEvent(pointer('pointermove', 125));

            expect(toc.elems.indicator.style.top).toBe('20px');
            expect(toc.elems.indicator.style.left).toBe('-30px');
            document.dispatchEvent(pointer('pointercancel', 125));
        });

        it('shows nothing over the place the item is in, between its siblings', () => {
            const toc = create();

            // Transport (30-120) is between Boundaries and Water: where it is is
            // not a place it can go to.
            drag(toc, 'transport', [45, 10], false);
            expect(toc.elems.indicator.hidden).toBe(false);

            layout(toc);
            document.dispatchEvent(pointer('pointermove', 75));

            expect(toc.elems.indicator.hidden).toBe(true);
            document.dispatchEvent(pointer('pointerup', 75));
        });

        it('shows nothing for an item that is alone in its group', () => {
            const toc = create([
                {
                    id: 'g',
                    label: 'G',
                    children: [{ id: 'only', label: 'Only' }],
                },
                { id: 'other', label: 'Other' },
            ]);
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            drag(toc, 'only', [45, 100, 10], false);

            expect(toc.elems.indicator.hidden).toBe(true);
            document.dispatchEvent(pointer('pointerup', 10));
            expect(heard).not.toHaveBeenCalled();
        });

        it('puts a layer at the end of its group when it is let go under the list', () => {
            const toc = create([
                { id: 'boundaries', label: 'Boundaries' },
                { id: 'water', label: 'Water' },
                {
                    id: 'transport',
                    label: 'Transport',
                    children: [
                        { id: 'roads', label: 'Roads' },
                        { id: 'rail', label: 'Railways' },
                    ],
                },
            ]);
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Under Railways, the last row, which is in Transport.
            drag(toc, 'boundaries', [15, 300]);

            expect(rowsOf(toc)).toEqual([
                'water',
                'transport',
                'roads',
                'rail',
                'boundaries',
            ]);
            expect(heard.mock.calls[0][0]).toMatchObject({
                id: 'boundaries',
                parentId: null,
                index: 2,
            });
        });

        it('does not move the last layer for being let go under the list', () => {
            const toc = create([
                {
                    id: 'transport',
                    label: 'Transport',
                    children: [{ id: 'roads', label: 'Roads' }],
                },
                { id: 'water', label: 'Water' },
            ]);
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            drag(toc, 'water', [75, 300]);

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)).toEqual(['transport', 'roads', 'water']);
        });

        it('moves a layer inside a group that is inside another group, and not out of it', () => {
            const toc = create([
                {
                    id: 'a',
                    label: 'A',
                    children: [
                        { id: 'a1', label: 'A1' },
                        { id: 'a2', label: 'A2' },
                        {
                            id: 'inner',
                            label: 'Inner',
                            children: [
                                { id: 'i1', label: 'I1' },
                                { id: 'i2', label: 'I2' },
                            ],
                        },
                    ],
                },
            ]);
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // I1 (120-150): up over A1, which is not in its group: nowhere to go.
            drag(toc, 'i1', [135, 90, 40]);
            expect(heard).not.toHaveBeenCalled();

            // Down to the lower half of I2 (150-180), its only sibling.
            drag(toc, 'i1', [135, 160, 175]);

            expect(rowsOf(toc)).toEqual(['a', 'a1', 'a2', 'inner', 'i2', 'i1']);
            expect(heard).toHaveBeenCalledWith({
                id: 'i1',
                parentId: 'inner',
                index: 1,
                order: ['a1', 'a2', 'i2', 'i1'],
            });
        });

        it('keeps the press from selecting text or starting a native drag', () => {
            const toc = create();
            layout(toc);
            const press = pointer('pointerdown', 15);

            handleOf(toc, 'boundaries').dispatchEvent(press);

            expect(press.defaultPrevented).toBe(true);
            document.dispatchEvent(pointer('pointercancel', 15));
        });

        it('ignores a press that is not with the main button', () => {
            const toc = create();
            layout(toc);

            handleOf(toc, 'boundaries').dispatchEvent(
                pointer('pointerdown', 15, 2)
            );

            expect(toc.classList.contains('is-dragging')).toBe(false);
        });

        it('ignores a second press while one item is being dragged', () => {
            const toc = create();
            drag(toc, 'boundaries', [15], false);

            handleOf(toc, 'water').dispatchEvent(pointer('pointerdown', 135));

            expect(li(toc, 'water').classList.contains('is-dragged')).toBe(
                false
            );
            expect(li(toc, 'boundaries').classList.contains('is-dragged')).toBe(
                true
            );
            document.dispatchEvent(pointer('pointercancel', 15));
        });

        it('stops listening to the pointer when the drag ends', () => {
            const toc = create();
            drag(toc, 'boundaries', [15, 100, 145]);
            const top = toc.elems.indicator.style.top;

            layout(toc);
            document.dispatchEvent(pointer('pointermove', 30));

            expect(toc.elems.indicator.hidden).toBe(true);
            expect(toc.elems.indicator.style.top).toBe(top);
        });

        it('can drag again after a drag ends', () => {
            const toc = create();

            drag(toc, 'boundaries', [15, 100, 145]);
            expect(rowsOf(toc)[0]).toBe('transport');

            // Boundaries is the last now (120-150): up to before Transport.
            drag(toc, 'boundaries', [135, 60, 5]);

            expect(rowsOf(toc)[0]).toBe('boundaries');
        });

        it('keeps the buttons right after a drop', () => {
            const toc = create();

            drag(toc, 'boundaries', [15, 100, 145]);

            expect(upOf(toc, 'boundaries').disabled).toBe(false);
            expect(downOf(toc, 'boundaries').disabled).toBe(true);
            expect(upOf(toc, 'transport').disabled).toBe(true);
        });

        it('ends the drag when the toc leaves the page, and drops nothing', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');
            drag(toc, 'boundaries', [15, 100, 145], false);

            toc.remove();
            document.dispatchEvent(pointer('pointerup', 145));

            expect(heard).not.toHaveBeenCalled();
            expect(toc.classList.contains('is-dragging')).toBe(false);
        });
    });
});
