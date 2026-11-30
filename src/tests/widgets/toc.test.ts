// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Button } from '@/ui/buttons';
import type { Switch } from '@/ui/switch';
import { Toc } from '@/widgets/toc/toc';
import type {
    TocItem,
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

        it('shows a group as a button with its label, and no switch', () => {
            const toc = create();

            const button = li(toc, 'transport').querySelector('button');
            expect(button?.textContent).toBe('Transport');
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

        /**
         * jsdom does not lay anything out: every row gets a box, 30 high, one
         * under the other, in the order of the page. The ones that are inside a
         * group that is closed get none, as they would not have one.
         */
        const layout = (toc: Toc): void => {
            let top = 0;
            for (const row of toc.querySelectorAll<HTMLElement>(
                'li[data-id]'
            )) {
                const id = row.dataset.id as string;
                const element = toc.elems.list.rowOf(id) as HTMLElement;
                const hidden = row.parentElement?.closest('ul[hidden]') != null;
                const height = hidden ? 0 : ROW;
                // A row that is not on the screen has no box at all (all zeros).
                const rect = hidden
                    ? {
                          top: 0,
                          bottom: 0,
                          left: 0,
                          right: 0,
                          width: 0,
                          height: 0,
                          x: 0,
                          y: 0,
                          toJSON: () => ({}),
                      }
                    : {
                          top,
                          bottom: top + height,
                          left: 10,
                          right: 210,
                          width: 200,
                          height,
                          x: 10,
                          y: top,
                          toJSON: () => ({}),
                      };
                element.getBoundingClientRect = () => rect;
                top += height;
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
            // The list is as wide as its rows, and as tall as all of them.
            toc.elems.list.getBoundingClientRect = () =>
                ({
                    top: 0,
                    left: 10,
                    bottom: top,
                    right: 210,
                    width: 200,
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

        it('moves a layer to after another one, down the list', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Boundaries (0-30): down to the lower half of Water (120-150).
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

            // Water (120-150): up to the upper half of Boundaries (0-30).
            drag(toc, 'water', [135, 60, 5]);

            expect(rowsOf(toc)).toEqual([
                'water',
                'boundaries',
                'transport',
                'roads',
                'rail',
            ]);
        });

        it('moves a layer into an open group, as its first item', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Water: onto Transport, which is 30-60 (below its first third).
            drag(toc, 'water', [135, 80, 50]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'water',
                'roads',
                'rail',
            ]);
            expect(heard).toHaveBeenCalledWith({
                id: 'water',
                parentId: 'transport',
                index: 0,
                order: ['boundaries', 'water', 'roads', 'rail'],
            });
        });

        it('moves a layer out of its group', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Roads (60-90): to the upper half of Boundaries.
            drag(toc, 'roads', [75, 40, 5]);

            expect(rowsOf(toc)).toEqual([
                'roads',
                'boundaries',
                'transport',
                'rail',
                'water',
            ]);
            expect(heard.mock.calls[0][0]).toMatchObject({
                id: 'roads',
                parentId: null,
                index: 0,
            });
        });

        it('puts a layer in a group before one of the layers in it', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Railways is 90-120: its upper half is before it, in Transport.
            drag(toc, 'water', [135, 100]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'roads',
                'water',
                'rail',
            ]);
            expect(heard.mock.calls[0][0]).toMatchObject({
                id: 'water',
                parentId: 'transport',
                index: 1,
            });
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

        it('moves a group, with what it holds', () => {
            const toc = create();

            // Transport (30-60): to the lower half of Water. Its rows are not
            // in the way: they are inside what is dragged.
            drag(toc, 'transport', [45, 100, 145]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'water',
                'transport',
                'roads',
                'rail',
            ]);
        });

        it('moves a layer into a group that is closed, as its last item, and opens it', () => {
            const toc = create();
            toc.elems.list.collapse('transport');
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');

            // Transport is 30-60 and holds no rows on the screen: Water is 60-90.
            // Its middle third is 40-50.
            drag(toc, 'water', [75, 60, 45]);

            expect(rowsOf(toc)).toEqual([
                'boundaries',
                'transport',
                'roads',
                'rail',
                'water',
            ]);
            expect(heard.mock.calls[0][0]).toMatchObject({
                id: 'water',
                parentId: 'transport',
                index: 2,
            });
            expect(toc.elems.list.expandedIds).toEqual(['transport']);
        });

        it('does not open the group it goes in if it was already open', () => {
            const toc = create();

            drag(toc, 'water', [135, 80, 50]);

            expect(toc.elems.list.expandedIds).toEqual(['transport']);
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

        it('is cancelled when the browser takes the pointer', () => {
            const toc = create();
            const heard = listen<TocOrderChangeDetail>(toc, 'orderchange');
            drag(toc, 'boundaries', [15, 100, 145], false);

            document.dispatchEvent(pointer('pointercancel', 145));
            document.dispatchEvent(pointer('pointerup', 145));

            expect(heard).not.toHaveBeenCalled();
            expect(rowsOf(toc)[0]).toBe('boundaries');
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

        it('shows a line before the row it would go before, and after the row it would go after', () => {
            const toc = create();
            const { indicator } = toc.elems;

            // Water (120-150), upper half: before it. The toc is at 0.
            drag(toc, 'boundaries', [15, 125], false);
            expect(indicator.hidden).toBe(false);
            expect(indicator.classList.contains('is-into')).toBe(false);
            expect(indicator.style.top).toBe('120px');
            expect(indicator.style.left).toBe('10px');
            expect(indicator.style.width).toBe('200px');
            expect(indicator.style.height).toBe('');

            // Lower half: after it.
            layout(toc);
            document.dispatchEvent(pointer('pointermove', 145));
            expect(indicator.style.top).toBe('150px');

            document.dispatchEvent(pointer('pointerup', 145));
            expect(indicator.hidden).toBe(true);
        });

        it('shows a box over the group it would go in', () => {
            const toc = create();
            const { indicator } = toc.elems;

            // Transport is 30-60: the rest after its first third.
            drag(toc, 'water', [135, 50], false);

            expect(indicator.hidden).toBe(false);
            expect(indicator.classList.contains('is-into')).toBe(true);
            expect(indicator.style.top).toBe('30px');
            expect(indicator.style.height).toBe('30px');

            // Away from the group, the line again.
            layout(toc);
            document.dispatchEvent(pointer('pointermove', 5));
            expect(indicator.classList.contains('is-into')).toBe(false);
            expect(indicator.style.height).toBe('');
            document.dispatchEvent(pointer('pointerup', 5));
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

        it('shows nothing over the place the item is in', () => {
            const toc = create();

            // Roads (60-90) is between Transport and Railways: its own row is
            // not a place it can go to, since it is where it is.
            drag(toc, 'roads', [75, 100], false);
            expect(toc.elems.indicator.hidden).toBe(false);

            layout(toc);
            document.dispatchEvent(pointer('pointermove', 80));

            expect(toc.elems.indicator.hidden).toBe(true);
            document.dispatchEvent(pointer('pointerup', 80));
        });

        it('puts a layer at the end of the top level when it is let go under the list, even if the last row is in a group', () => {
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

        it('does not put the last layer in the group before it for being let go under the list', () => {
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

        it('shows a line under the whole list, as wide as it is, for the end', () => {
            const toc = create();
            const { indicator } = toc.elems;

            // Water is the last row and it is dragged: the last row that is left
            // ends at 120, and the list at 150.
            drag(toc, 'water', [135, 300], false);

            expect(indicator.hidden).toBe(false);
            expect(indicator.classList.contains('is-into')).toBe(false);
            expect(indicator.style.top).toBe('150px');
            expect(indicator.style.left).toBe('10px');
            expect(indicator.style.width).toBe('200px');
            document.dispatchEvent(pointer('pointerup', 300));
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
