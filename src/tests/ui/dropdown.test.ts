// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dropdown } from '@/ui/dropdown/dropdown';
import type {
    DropdownActiveChangeDetail,
    DropdownSelectDetail,
} from '@/ui/dropdown';

const ITEMS = ['Roads', 'Rivers', 'Buildings'];

/** A dropdown in the page, with `items` and the attributes given. */
const create = (
    items: string[] = ITEMS,
    attrs: Record<string, string> = {}
): Dropdown<string> => {
    const element = new Dropdown<string>();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    element.items = items;
    return document.body.appendChild(element);
};

/** The options the user sees: the rows that are options, not the headings. */
const options = <T>(dropdown: Dropdown<T>): HTMLElement[] =>
    Array.from(dropdown.querySelectorAll<HTMLElement>('[role=option]'));

/** Every row of the list, the headings included, in the order of the items. */
const rows = <T>(dropdown: Dropdown<T>): HTMLElement[] =>
    Array.from(dropdown.querySelectorAll<HTMLElement>('.dropdown__option'));

/**
 * An element in the page whose box is at `rect`: jsdom has no layout. Its top
 * is 30px over its bottom unless it is said.
 */
const anchorAt = (rect: {
    bottom: number;
    left: number;
    width: number;
    top?: number;
}) => {
    const anchor = document.createElement('input');
    document.body.append(anchor);
    const box = { top: rect.bottom - 30, ...rect };
    anchor.getBoundingClientRect = () => box as DOMRect;
    return { anchor, box };
};

/** The height of the viewport the lists are placed in (jsdom says 0). */
const viewportHeight = (height: number): void => {
    Object.defineProperty(document.documentElement, 'clientHeight', {
        configurable: true,
        value: height,
    });
};

/** The height the list takes, which depends on a layout jsdom does not have. */
const listHeight = (dropdown: Dropdown<string>, height: number) => {
    const size = { height };
    Object.defineProperty(dropdown, 'offsetHeight', {
        configurable: true,
        get: () => size.height,
    });
    return size;
};

/** Listens to an event of the dropdown and returns what it hears. */
const listen = <D>(
    dropdown: HTMLElement,
    name: string
): ReturnType<typeof vi.fn<(detail: D) => void>> => {
    const heard = vi.fn<(detail: D) => void>();
    dropdown.addEventListener(name, (event) =>
        heard((event as CustomEvent<D>).detail)
    );
    return heard;
};

/** The observers the dropdown has made, for the tests to fire. */
class FakeResizeObserver {
    static instances: FakeResizeObserver[] = [];
    observe = vi.fn();
    disconnect = vi.fn();
    constructor(public callback: () => void) {
        FakeResizeObserver.instances.push(this);
    }
}

beforeEach(() => {
    FakeResizeObserver.instances = [];
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    viewportHeight(800);
});

afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document.documentElement, 'clientHeight');
    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
});

describe('Dropdown', () => {
    describe('render', () => {
        it('renders a listbox, as a popover that nobody closes for it', () => {
            const dropdown = create();
            const { list } = dropdown.elems;

            expect(dropdown.classList.contains('dropdown-component')).toBe(
                true
            );
            expect(list.getAttribute('role')).toBe('listbox');
            expect(list.id).toBe(dropdown.listId);
            expect(dropdown.getAttribute('popover')).toBe('manual');
            expect(dropdown.classList.contains('is-shown')).toBe(false);
        });

        it('names the list with `label`', () => {
            const dropdown = create(ITEMS, { label: 'Layers' });
            expect(dropdown.elems.list.getAttribute('aria-label')).toBe(
                'Layers'
            );

            dropdown.label = '';
            expect(dropdown.elems.list.hasAttribute('aria-label')).toBe(false);

            dropdown.label = 'Places';
            expect(dropdown.elems.list.getAttribute('aria-label')).toBe(
                'Places'
            );
        });
    });

    describe('items', () => {
        it('makes an option for each item, with its own id', () => {
            const dropdown = create();
            const shown = options(dropdown);

            expect(shown.map((option) => option.textContent)).toEqual(ITEMS);
            expect(
                shown.every((o) => o.getAttribute('role') === 'option')
            ).toBe(true);
            expect(new Set(shown.map((option) => option.id)).size).toBe(3);
            expect(shown[0].id.startsWith(dropdown.listId)).toBe(true);
        });

        it('shows the text of an item as text, never as HTML', () => {
            const dropdown = create(['<img src=x onerror=alert(1)>']);

            expect(dropdown.elems.list.querySelector('img')).toBeNull();
            expect(options(dropdown)[0].textContent).toBe(
                '<img src=x onerror=alert(1)>'
            );
        });

        it('draws an item with `renderItem`, a string or a node, and draws again when it changes', () => {
            const dropdown = create();

            dropdown.renderItem = (item) => item.toUpperCase();
            expect(options(dropdown)[0].textContent).toBe('ROADS');

            dropdown.renderItem = (item) => {
                const row = document.createElement('span');
                row.className = 'row';
                row.textContent = `${item.length} letters`;
                return row;
            };
            const first = options(dropdown)[0];
            expect(first.querySelector('.row')?.textContent).toBe('5 letters');
            expect(first.getAttribute('role')).toBe('option');
        });

        it('does not parse what `renderItem` returns as a string either', () => {
            const dropdown = create();
            dropdown.renderItem = () => '<b>bold</b>';

            expect(dropdown.elems.list.querySelector('b')).toBeNull();
            expect(options(dropdown)[0].textContent).toBe('<b>bold</b>');
        });

        it('takes any kind of item', () => {
            const dropdown = new Dropdown<{ name: string }>();
            dropdown.renderItem = (layer) => layer.name;
            dropdown.items = [{ name: 'Roads' }, { name: 'Rivers' }];
            document.body.append(dropdown);

            expect(options(dropdown).map((o) => o.textContent)).toEqual([
                'Roads',
                'Rivers',
            ]);
        });

        it('keeps its own copy of the array', () => {
            const items = ['Roads'];
            const dropdown = create(items);

            items.push('Rivers');

            expect(dropdown.items).toEqual(['Roads']);
            expect(options(dropdown)).toHaveLength(1);
        });

        it('draws the items it was given before it was in the page', () => {
            const dropdown = new Dropdown<string>();
            dropdown.items = ITEMS;
            dropdown.value = 'Rivers';
            expect(dropdown.rendered).toBe(false);

            document.body.append(dropdown);

            expect(options(dropdown)).toHaveLength(3);
            expect(options(dropdown)[1].getAttribute('aria-selected')).toBe(
                'true'
            );
        });

        it('replaces the options when the items change, with none active', () => {
            const dropdown = create();
            dropdown.activeIndex = 1;

            dropdown.items = ['Parks'];

            expect(options(dropdown).map((o) => o.textContent)).toEqual([
                'Parks',
            ]);
            expect(dropdown.activeIndex).toBe(-1);
            expect(dropdown.activeId).toBe('');
        });
    });

    describe('open', () => {
        it('is on the screen only when it is open and has items', () => {
            const dropdown = create([]);

            dropdown.open = true;
            expect(dropdown.classList.contains('is-shown')).toBe(false);

            dropdown.items = ITEMS;
            expect(dropdown.classList.contains('is-shown')).toBe(true);

            dropdown.items = [];
            expect(dropdown.classList.contains('is-shown')).toBe(false);
            expect(dropdown.open).toBe(true);

            dropdown.items = ITEMS;
            dropdown.open = false;
            expect(dropdown.classList.contains('is-shown')).toBe(false);
        });

        it('is on the screen when it enters the page already open', () => {
            const dropdown = new Dropdown<string>();
            dropdown.items = ITEMS;
            dropdown.open = true;

            document.body.append(dropdown);

            expect(dropdown.classList.contains('is-shown')).toBe(true);
        });

        it('does not hide itself when an item is picked', () => {
            const dropdown = create();
            dropdown.open = true;

            options(dropdown)[0].click();

            expect(dropdown.open).toBe(true);
            expect(dropdown.classList.contains('is-shown')).toBe(true);
        });
    });

    describe('active item', () => {
        it('moves down and wraps at the end', () => {
            const dropdown = create();

            dropdown.move(1);
            expect(dropdown.activeIndex).toBe(0);
            dropdown.move(1);
            dropdown.move(1);
            expect(dropdown.activeIndex).toBe(2);
            dropdown.move(1);
            expect(dropdown.activeIndex).toBe(0);
        });

        it('moves up and wraps at the start; from none it goes to the last', () => {
            const dropdown = create();

            dropdown.move(-1);
            expect(dropdown.activeIndex).toBe(2);
            dropdown.move(-1);
            expect(dropdown.activeIndex).toBe(1);

            dropdown.activeIndex = 0;
            dropdown.move(-1);
            expect(dropdown.activeIndex).toBe(2);
        });

        it('does not move with no items', () => {
            const dropdown = create([]);

            dropdown.move(1);
            dropdown.move(-1);

            expect(dropdown.activeIndex).toBe(-1);
        });

        it('marks one option as active, and gives its id and item', () => {
            const dropdown = create();

            dropdown.activeIndex = 1;
            expect(
                options(dropdown).map((o) => o.classList.contains('is-active'))
            ).toEqual([false, true, false]);
            expect(dropdown.activeId).toBe(options(dropdown)[1].id);
            expect(dropdown.activeItem).toBe('Rivers');

            dropdown.activeIndex = 2;
            expect(
                options(dropdown).map((o) => o.classList.contains('is-active'))
            ).toEqual([false, false, true]);
        });

        it('has none active when the position is not an item', () => {
            const dropdown = create();
            dropdown.activeIndex = 1;

            dropdown.activeIndex = 3;
            expect(dropdown.activeIndex).toBe(-1);

            dropdown.activeIndex = 1;
            dropdown.activeIndex = -5;
            expect(dropdown.activeIndex).toBe(-1);
            expect(dropdown.activeItem).toBeUndefined();
        });

        it('dispatches `activechange` for every change, and only for a change', () => {
            const dropdown = create();
            const heard = listen<DropdownActiveChangeDetail>(
                dropdown,
                'activechange'
            );

            dropdown.move(1);
            dropdown.activeIndex = 0;
            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenLastCalledWith({
                index: 0,
                id: options(dropdown)[0].id,
            });

            dropdown.move(1);
            expect(heard).toHaveBeenLastCalledWith({
                index: 1,
                id: options(dropdown)[1].id,
            });

            dropdown.activeIndex = -1;
            expect(heard).toHaveBeenLastCalledWith({ index: -1, id: '' });
            expect(heard).toHaveBeenCalledTimes(3);
        });

        it('says so when new items leave none active', () => {
            const dropdown = create();
            dropdown.activeIndex = 1;
            const heard = listen<DropdownActiveChangeDetail>(
                dropdown,
                'activechange'
            );

            dropdown.items = ['Parks'];
            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenLastCalledWith({ index: -1, id: '' });

            dropdown.items = ['Lakes'];
            expect(heard).toHaveBeenCalledTimes(1);
        });

        it('brings the active item into view when the keys move to it, not for the mouse', () => {
            const dropdown = create();
            const scroll = vi.fn();
            for (const option of options(dropdown)) {
                option.scrollIntoView = scroll;
            }

            dropdown.move(1);
            expect(scroll).toHaveBeenCalledTimes(1);
            expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });

            options(dropdown)[2].dispatchEvent(
                new MouseEvent('mousemove', { bubbles: true, clientX: 4 })
            );
            expect(dropdown.activeIndex).toBe(2);
            expect(scroll).toHaveBeenCalledTimes(1);
        });
    });

    describe('disabled items', () => {
        /** Roads, [Rivers], Buildings, [Parks]: Rivers and Parks are disabled. */
        const withTwoDisabled = (): Dropdown<string> => {
            const dropdown = create(['Roads', 'Rivers', 'Buildings', 'Parks']);
            dropdown.isItemDisabled = (item) =>
                item === 'Rivers' || item === 'Parks';
            return dropdown;
        };

        it('are drawn as disabled for the screen reader, and the others are not', () => {
            const dropdown = withTwoDisabled();

            expect(
                options(dropdown).map((o) => o.getAttribute('aria-disabled'))
            ).toEqual([null, 'true', null, 'true']);
            expect(dropdown.isItemDisabled('Rivers')).toBe(true);
        });

        it('have none by default', () => {
            const dropdown = create();

            expect(
                options(dropdown).some((o) => o.hasAttribute('aria-disabled'))
            ).toBe(false);
        });

        it('are still options, only dimmed', () => {
            const dropdown = withTwoDisabled();

            expect(options(dropdown)).toHaveLength(4);
            expect(
                options(dropdown).some((o) =>
                    o.classList.contains('dropdown__heading')
                )
            ).toBe(false);
        });

        it('are not skipped by the keys: they stop on them', () => {
            const dropdown = withTwoDisabled();

            dropdown.move(1);
            expect(dropdown.activeItem).toBe('Roads');
            dropdown.move(1);
            expect(dropdown.activeItem).toBe('Rivers');
            dropdown.move(1);
            expect(dropdown.activeItem).toBe('Buildings');
            dropdown.move(1);
            expect(dropdown.activeItem).toBe('Parks');
            dropdown.move(1); // wraps
            expect(dropdown.activeItem).toBe('Roads');
            expect(options(dropdown)[0].classList.contains('is-active')).toBe(
                true
            );
        });

        it('can be the active item, and their id is the active id', () => {
            const dropdown = withTwoDisabled();

            dropdown.activeIndex = 3;

            expect(dropdown.activeItem).toBe('Parks');
            expect(dropdown.activeId).toBe(options(dropdown)[3].id);
        });

        it('are not picked by Enter when they are the active item', () => {
            const dropdown = withTwoDisabled();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );
            dropdown.activeIndex = 1;

            dropdown.selectActive();

            expect(heard).not.toHaveBeenCalled();
            expect(dropdown.value).toBeUndefined();
            expect(dropdown.activeItem).toBe('Rivers');
        });

        it('are not picked by a click, and nothing is heard', () => {
            const dropdown = withTwoDisabled();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            options(dropdown)[1].click();

            expect(heard).not.toHaveBeenCalled();
            expect(dropdown.value).toBeUndefined();
        });

        it('become the active item when the mouse passes over them', () => {
            const dropdown = withTwoDisabled();
            dropdown.activeIndex = 2;

            options(dropdown)[1].dispatchEvent(
                new MouseEvent('mousemove', {
                    bubbles: true,
                    clientX: 8,
                    clientY: 9,
                })
            );

            expect(dropdown.activeItem).toBe('Rivers');
        });

        it('keep the active item when they are the ones that change', () => {
            const dropdown = create();
            dropdown.activeIndex = 1;
            const heard = listen<DropdownActiveChangeDetail>(
                dropdown,
                'activechange'
            );

            dropdown.isItemDisabled = (item) => item === 'Rivers';

            expect(dropdown.activeItem).toBe('Rivers');
            expect(heard).not.toHaveBeenCalled();
        });

        it('can be the value that is shown as selected', () => {
            const dropdown = withTwoDisabled();

            dropdown.value = 'Rivers';

            expect(options(dropdown)[1].getAttribute('aria-selected')).toBe(
                'true'
            );
        });

        it('are asked again for new items', () => {
            const dropdown = withTwoDisabled();

            dropdown.items = ['Parks', 'Lakes'];

            expect(
                options(dropdown).map((o) => o.getAttribute('aria-disabled'))
            ).toEqual(['true', null]);
        });
    });

    describe('headings (items that cannot be selected)', () => {
        /** [Transport], Roads, Airports, [Water], Rivers: the headings are not options. */
        const GROUPED = ['Transport', 'Roads', 'Airports', 'Water', 'Rivers'];
        const isOption = (item: string): boolean =>
            item !== 'Transport' && item !== 'Water';
        const withHeadings = (): Dropdown<string> => {
            const dropdown = create(GROUPED);
            dropdown.isItemSelectable = isOption;
            return dropdown;
        };

        it('are drawn as plain text, not as options', () => {
            const dropdown = withHeadings();

            expect(rows(dropdown).map((o) => o.getAttribute('role'))).toEqual([
                'presentation',
                'option',
                'option',
                'presentation',
                'option',
            ]);
            expect(rows(dropdown)[0].textContent).toBe('Transport');
            expect(
                rows(dropdown)[0].classList.contains('dropdown__heading')
            ).toBe(true);
            expect(rows(dropdown)[0].hasAttribute('aria-selected')).toBe(false);
            expect(rows(dropdown)[1].hasAttribute('aria-selected')).toBe(true);
        });

        it('are all options by default', () => {
            const dropdown = create();

            expect(
                rows(dropdown).every((o) => o.getAttribute('role') === 'option')
            ).toBe(true);
            expect(dropdown.isItemSelectable('anything')).toBe(true);
        });

        it('make a group of themselves and the options after them, named by the heading', () => {
            const dropdown = withHeadings();
            const { list } = dropdown.elems;
            const groups = Array.from(list.children) as HTMLElement[];

            expect(groups).toHaveLength(2);
            expect(groups.map((g) => g.getAttribute('role'))).toEqual([
                'group',
                'group',
            ]);
            expect(
                groups.map((g) =>
                    Array.from(g.children).map((child) => child.textContent)
                )
            ).toEqual([
                ['Transport', 'Roads', 'Airports'],
                ['Water', 'Rivers'],
            ]);
            for (const group of groups) {
                const label = document.getElementById(
                    group.getAttribute('aria-labelledby') ?? ''
                );
                expect(label).toBe(group.firstElementChild);
            }
        });

        it('leave the options before the first one out of any group', () => {
            const dropdown = create(['Top', 'Transport', 'Roads']);
            dropdown.isItemSelectable = (item) => item !== 'Transport';

            const children = Array.from(dropdown.elems.list.children);

            expect(children.map((c) => c.getAttribute('role'))).toEqual([
                'option',
                'group',
            ]);
            expect(children[0].textContent).toBe('Top');
            expect(children[1].textContent).toBe('TransportRoads');
        });

        it('make no group when there are none', () => {
            const dropdown = create();

            expect(
                Array.from(dropdown.elems.list.children).every(
                    (child) => child.getAttribute('role') === 'option'
                )
            ).toBe(true);
            expect(dropdown.querySelector('[role=group]')).toBeNull();
        });

        it('make an empty group when they follow each other', () => {
            const dropdown = create(['One', 'Two', 'Roads']);
            dropdown.isItemSelectable = (item) => item === 'Roads';

            const groups = Array.from(
                dropdown.querySelectorAll('[role=group]')
            );

            expect(groups).toHaveLength(2);
            expect(groups.map((g) => g.children.length)).toEqual([1, 2]);
        });

        it('are drawn again as groups when the predicate changes', () => {
            const dropdown = create(GROUPED);
            expect(dropdown.querySelectorAll('[role=group]')).toHaveLength(0);

            dropdown.isItemSelectable = isOption;
            expect(dropdown.querySelectorAll('[role=group]')).toHaveLength(2);

            dropdown.isItemSelectable = () => true;
            expect(dropdown.querySelectorAll('[role=group]')).toHaveLength(0);
        });

        it('leave the position of the items as it was, inside or outside a group', () => {
            const dropdown = withHeadings();

            dropdown.activeIndex = 4;

            expect(dropdown.activeItem).toBe('Rivers');
            expect(dropdown.activeId).toBe(rows(dropdown)[4].id);
            expect(
                (
                    dropdown.querySelector(
                        `#${dropdown.activeId}`
                    ) as HTMLElement
                ).parentElement?.getAttribute('role')
            ).toBe('group');
        });

        it('are skipped by the keys, in both directions and when it wraps', () => {
            const dropdown = withHeadings();

            const visited = [];
            for (let step = 0; step < 4; step++) {
                dropdown.move(1);
                visited.push(dropdown.activeItem);
            }
            expect(visited).toEqual(['Roads', 'Airports', 'Rivers', 'Roads']);

            dropdown.move(-1); // back over the heading, and wraps to the end
            expect(dropdown.activeItem).toBe('Rivers');
            dropdown.move(-1);
            expect(dropdown.activeItem).toBe('Airports');
        });

        it('are skipped by the keys when it moves up from none', () => {
            const dropdown = withHeadings();

            dropdown.move(-1);

            expect(dropdown.activeItem).toBe('Rivers');
        });

        it('are skipped by the keys when the first and the last ones are headings', () => {
            const dropdown = create(['Top', 'Roads', 'Rivers', 'Bottom']);
            dropdown.isItemSelectable = (item) =>
                item !== 'Top' && item !== 'Bottom';

            dropdown.move(1);
            expect(dropdown.activeItem).toBe('Roads');
            dropdown.activeIndex = -1;
            dropdown.move(-1);
            expect(dropdown.activeItem).toBe('Rivers');
        });

        it('are not moved to when every item is one of them', () => {
            const dropdown = create();
            dropdown.isItemSelectable = () => false;

            dropdown.move(1);
            dropdown.move(-1);

            expect(dropdown.activeIndex).toBe(-1);
        });

        it('cannot be made the active item', () => {
            const dropdown = withHeadings();
            dropdown.activeIndex = 1;

            dropdown.activeIndex = 0;

            expect(dropdown.activeIndex).toBe(-1);
        });

        it('are not picked by a click, and nothing is heard', () => {
            const dropdown = withHeadings();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            rows(dropdown)[0].click();

            expect(heard).not.toHaveBeenCalled();
            expect(dropdown.value).toBeUndefined();
            expect(dropdown.activeIndex).toBe(-1);
        });

        it('do not take the active item when the mouse passes over them', () => {
            const dropdown = withHeadings();
            dropdown.activeIndex = 2;

            rows(dropdown)[3].dispatchEvent(
                new MouseEvent('mousemove', {
                    bubbles: true,
                    clientX: 8,
                    clientY: 9,
                })
            );

            expect(dropdown.activeItem).toBe('Airports');
        });

        it('are never shown as selected', () => {
            const dropdown = withHeadings();

            dropdown.value = 'Water';

            expect(rows(dropdown)[3].hasAttribute('aria-selected')).toBe(false);
        });

        it('mean nothing as disabled', () => {
            const dropdown = withHeadings();
            dropdown.isItemDisabled = () => true;

            expect(rows(dropdown)[0].hasAttribute('aria-disabled')).toBe(false);
            expect(rows(dropdown)[1].getAttribute('aria-disabled')).toBe(
                'true'
            );
        });

        it('stop being the active item when it stops being an option, and says so', () => {
            const dropdown = create(GROUPED);
            dropdown.activeIndex = 3;
            const heard = listen<DropdownActiveChangeDetail>(
                dropdown,
                'activechange'
            );

            dropdown.isItemSelectable = (item) => item !== 'Water';

            expect(dropdown.activeIndex).toBe(-1);
            expect(heard).toHaveBeenCalledWith({ index: -1, id: '' });
        });

        it('keep the active item when another one stops being an option', () => {
            const dropdown = create(GROUPED);
            dropdown.activeIndex = 1;
            const heard = listen<DropdownActiveChangeDetail>(
                dropdown,
                'activechange'
            );

            dropdown.isItemSelectable = (item) => item !== 'Water';

            expect(dropdown.activeItem).toBe('Roads');
            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('picking', () => {
        it('picks the active item with selectActive()', () => {
            const dropdown = create();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );
            dropdown.activeIndex = 1;

            dropdown.selectActive();

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ item: 'Rivers', index: 1 });
            expect(dropdown.value).toBe('Rivers');
        });

        it('does nothing with selectActive() when no item is active', () => {
            const dropdown = create();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            dropdown.selectActive();

            expect(heard).not.toHaveBeenCalled();
            expect(dropdown.value).toBeUndefined();
        });

        it('picks an item when it is clicked, and makes it the active one', () => {
            const dropdown = create();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            options(dropdown)[2].click();

            expect(heard).toHaveBeenCalledWith({ item: 'Buildings', index: 2 });
            expect(dropdown.activeIndex).toBe(2);
            expect(dropdown.value).toBe('Buildings');
        });

        it('picks the item when a click lands on something inside what `renderItem` drew', () => {
            const dropdown = create();
            dropdown.renderItem = (item) => {
                const row = document.createElement('div');
                const name = document.createElement('b');
                name.textContent = item;
                row.append(name);
                return row;
            };
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            options(dropdown)[1].querySelector('b')?.click();

            expect(heard).toHaveBeenCalledWith({ item: 'Rivers', index: 1 });
        });

        it('picks an item again when it is picked a second time', () => {
            const dropdown = create();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            options(dropdown)[0].click();
            options(dropdown)[0].click();

            expect(heard).toHaveBeenCalledTimes(2);
        });

        it('ignores a click on the list that is not on an item', () => {
            const dropdown = create();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            dropdown.elems.list.click();

            expect(heard).not.toHaveBeenCalled();
        });

        it('bubbles the event', () => {
            const dropdown = create();
            const onPage = vi.fn();
            document.body.addEventListener('itemselect', onPage);

            options(dropdown)[0].click();

            expect(onPage).toHaveBeenCalledTimes(1);
        });
    });

    describe('value', () => {
        it('marks the option of the value as selected, without an event', () => {
            const dropdown = create();
            const heard = listen<DropdownSelectDetail<string>>(
                dropdown,
                'itemselect'
            );

            dropdown.value = 'Rivers';

            expect(
                options(dropdown).map((o) => o.getAttribute('aria-selected'))
            ).toEqual(['false', 'true', 'false']);
            expect(heard).not.toHaveBeenCalled();

            dropdown.value = undefined;
            expect(
                options(dropdown).map((o) => o.getAttribute('aria-selected'))
            ).toEqual(['false', 'false', 'false']);
        });

        it('keeps the mark when the items are replaced by others that have it', () => {
            const dropdown = create();
            dropdown.value = 'Rivers';

            dropdown.items = ['Rivers', 'Parks'];
            expect(
                options(dropdown).map((o) => o.getAttribute('aria-selected'))
            ).toEqual(['true', 'false']);

            dropdown.items = ['Parks'];
            expect(options(dropdown)[0].getAttribute('aria-selected')).toBe(
                'false'
            );
        });

        it('finds the value among objects by the object, not by what is in it', () => {
            const roads = { name: 'Roads' };
            const dropdown = new Dropdown<{ name: string }>();
            dropdown.items = [{ name: 'Roads' }, roads];
            document.body.append(dropdown);

            dropdown.value = roads;

            expect(
                options(dropdown).map((o) => o.getAttribute('aria-selected'))
            ).toEqual(['false', 'true']);
        });
    });

    describe('mouse', () => {
        it('keeps the focus where it is when an item is pressed', () => {
            const dropdown = create();
            const press = new MouseEvent('mousedown', {
                bubbles: true,
                cancelable: true,
            });

            options(dropdown)[0].dispatchEvent(press);

            expect(press.defaultPrevented).toBe(true);
        });

        it('makes the item under the mouse the active one when the mouse moves', () => {
            const dropdown = create();

            options(dropdown)[1].dispatchEvent(
                new MouseEvent('mousemove', {
                    bubbles: true,
                    clientX: 10,
                    clientY: 20,
                })
            );

            expect(dropdown.activeIndex).toBe(1);
        });

        it('ignores a mouse move that is the last one repeated, as after a scroll', () => {
            const dropdown = create();
            const move = (index: number, x: number, y: number): void => {
                options(dropdown)[index].dispatchEvent(
                    new MouseEvent('mousemove', {
                        bubbles: true,
                        clientX: x,
                        clientY: y,
                    })
                );
            };

            move(0, 10, 20);
            dropdown.move(1); // the keys go on to the next one
            expect(dropdown.activeIndex).toBe(1);

            move(0, 10, 20); // the browser repeats the move after the scroll
            expect(dropdown.activeIndex).toBe(1);

            move(0, 11, 20); // the user moves the mouse
            expect(dropdown.activeIndex).toBe(0);
        });
    });

    describe('anchor', () => {
        it('goes under the anchor, as wide as it is', () => {
            const dropdown = create();
            const { anchor } = anchorAt({ bottom: 40, left: 12, width: 200 });
            dropdown.anchor = anchor;

            dropdown.open = true;

            expect(dropdown.style.top).toBe('40px');
            expect(dropdown.style.left).toBe('12px');
            expect(dropdown.style.width).toBe('200px');
            expect(dropdown.anchor).toBe(anchor);
        });

        it('is placed again when it opens, with the anchor where it is then', () => {
            const dropdown = create();
            const { anchor, box } = anchorAt({
                bottom: 40,
                left: 12,
                width: 200,
            });
            dropdown.anchor = anchor;
            dropdown.open = true;
            dropdown.open = false;

            box.bottom = 90;
            dropdown.open = true;

            expect(dropdown.style.top).toBe('90px');
        });

        it('follows the anchor when something scrolls or the window is resized', () => {
            const dropdown = create();
            const { anchor, box } = anchorAt({
                bottom: 40,
                left: 12,
                width: 200,
            });
            dropdown.anchor = anchor;
            dropdown.open = true;

            // A scroll does not bubble, but the document captures the one of
            // any element, such as a panel the anchor is in.
            const panel = document.createElement('div');
            document.body.append(panel);
            box.bottom = 30;
            panel.dispatchEvent(new Event('scroll'));
            expect(dropdown.style.top).toBe('30px');

            box.left = 50;
            window.dispatchEvent(new Event('resize'));
            expect(dropdown.style.left).toBe('50px');
        });

        it('does not move when it is its own list that scrolls', () => {
            const dropdown = create();
            const { anchor, box } = anchorAt({
                bottom: 40,
                left: 12,
                width: 200,
            });
            dropdown.anchor = anchor;
            dropdown.open = true;

            box.bottom = 30;
            dropdown.elems.list.dispatchEvent(new Event('scroll'));

            expect(dropdown.style.top).toBe('40px');
        });

        it('follows the anchor when it changes size', () => {
            const dropdown = create();
            const { anchor, box } = anchorAt({
                bottom: 40,
                left: 12,
                width: 200,
            });
            dropdown.anchor = anchor;
            dropdown.open = true;
            const [observer] = FakeResizeObserver.instances;

            expect(observer.observe).toHaveBeenCalledWith(anchor);

            box.width = 320;
            observer.callback();
            expect(dropdown.style.width).toBe('320px');
        });

        it('stops following the anchor when it closes, or has no items', () => {
            const dropdown = create();
            const { anchor, box } = anchorAt({
                bottom: 40,
                left: 12,
                width: 200,
            });
            dropdown.anchor = anchor;
            dropdown.open = true;
            const [observer] = FakeResizeObserver.instances;

            dropdown.open = false;
            box.bottom = 99;
            document.body.dispatchEvent(new Event('scroll', { bubbles: true }));
            window.dispatchEvent(new Event('resize'));

            expect(dropdown.style.top).toBe('40px');
            expect(observer.disconnect).toHaveBeenCalled();

            dropdown.open = true;
            expect(dropdown.style.top).toBe('99px');

            dropdown.items = [];
            box.bottom = 7;
            window.dispatchEvent(new Event('resize'));
            expect(dropdown.style.top).toBe('99px');
        });

        it('follows a new anchor while it is open', () => {
            const dropdown = create();
            const first = anchorAt({ bottom: 40, left: 12, width: 200 });
            dropdown.anchor = first.anchor;
            dropdown.open = true;

            const second = anchorAt({ bottom: 70, left: 5, width: 100 });
            dropdown.anchor = second.anchor;

            expect(dropdown.style.top).toBe('70px');
            expect(dropdown.style.width).toBe('100px');
            expect(
                FakeResizeObserver.instances[0].disconnect
            ).toHaveBeenCalled();
            expect(
                FakeResizeObserver.instances[1].observe
            ).toHaveBeenCalledWith(second.anchor);

            second.box.bottom = 75;
            window.dispatchEvent(new Event('resize'));
            expect(dropdown.style.top).toBe('75px');
        });

        it('opens with no anchor, where its style leaves it', () => {
            const dropdown = create();

            dropdown.open = true;

            expect(dropdown.classList.contains('is-shown')).toBe(true);
            expect(dropdown.style.top).toBe('');
            expect(dropdown.style.bottom).toBe('');
            expect(dropdown.classList.contains('is-above')).toBe(false);
        });

        it('works in a browser with no ResizeObserver', () => {
            vi.stubGlobal('ResizeObserver', undefined);
            const dropdown = create();
            const { anchor } = anchorAt({ bottom: 40, left: 12, width: 200 });
            dropdown.anchor = anchor;

            dropdown.open = true;

            expect(dropdown.style.top).toBe('40px');
        });
    });

    describe('above the anchor', () => {
        /**
         * A dropdown that takes `height`, under an anchor in a short viewport.
         * It has `flip` on, which is what these tests are about, unless it
         * is said.
         */
        const setup = (
            height: number,
            rect: { top: number; bottom: number },
            viewport = 400,
            flip = true
        ) => {
            viewportHeight(viewport);
            const dropdown = create();
            dropdown.flip = flip;
            const size = listHeight(dropdown, height);
            const { anchor, box } = anchorAt({ left: 12, width: 200, ...rect });
            dropdown.anchor = anchor;
            return { dropdown, size, box };
        };

        it('stays under the anchor when it fits there', () => {
            const { dropdown } = setup(150, { top: 100, bottom: 130 });

            dropdown.open = true;

            expect(dropdown.style.top).toBe('130px');
            expect(dropdown.style.bottom).toBe('');
            expect(dropdown.classList.contains('is-above')).toBe(false);
        });

        it('goes above the anchor when it does not fit under it and does fit above', () => {
            // 40px under the anchor, 330px over it, and the list takes 150px.
            // The window is taller (jsdom says 768px) than the viewport, as
            // with a horizontal scrollbar: the room is the viewport's.
            const { dropdown } = setup(150, { top: 330, bottom: 360 });

            dropdown.open = true;

            expect(dropdown.classList.contains('is-above')).toBe(true);
            expect(dropdown.style.top).toBe('auto');
            // From the bottom of the viewport to the top of the anchor.
            expect(dropdown.style.bottom).toBe('70px');
            expect(dropdown.style.left).toBe('12px');
            expect(dropdown.style.width).toBe('200px');
        });

        it('stays under the anchor when it fits in neither place', () => {
            // 220px under the anchor, 150px over it, and the list takes 300px.
            const { dropdown } = setup(300, { top: 150, bottom: 180 });

            dropdown.open = true;

            expect(dropdown.classList.contains('is-above')).toBe(false);
            expect(dropdown.style.top).toBe('180px');
            expect(dropdown.style.bottom).toBe('');
        });

        it('stays under the anchor when it fits there exactly', () => {
            // 150px under the anchor, and the list takes 150px.
            const { dropdown } = setup(150, { top: 220, bottom: 250 });

            dropdown.open = true;

            expect(dropdown.classList.contains('is-above')).toBe(false);
            expect(dropdown.style.top).toBe('250px');
        });

        it('goes above the anchor when it fits there exactly', () => {
            // 20px under the anchor, 150px over it, and the list takes 150px.
            const { dropdown } = setup(150, { top: 150, bottom: 180 }, 200);

            dropdown.open = true;

            expect(dropdown.classList.contains('is-above')).toBe(true);
            expect(dropdown.style.bottom).toBe('50px');
        });

        it('counts the gap that sets the list apart from the anchor', () => {
            // 100px under the anchor: the list takes 95px and the gap 10px.
            const { dropdown } = setup(95, { top: 270, bottom: 300 });
            dropdown.style.marginTop = '10px';

            dropdown.open = true;

            expect(dropdown.classList.contains('is-above')).toBe(true);
        });

        it('measures the gap as it is under the anchor, so it does not flip back and forth', () => {
            // The stylesheet of the component: the gap is over the list, and
            // under it when the list is above the anchor.
            const style = document.createElement('style');
            style.textContent = `
                .dropdown-component { margin: 10px 0 0; }
                .dropdown-component.is-above { margin: 0 0 10px; }
            `;
            document.head.append(style);

            try {
                // 100px under the anchor: the list takes 95px and the gap 10px.
                const { dropdown } = setup(95, { top: 270, bottom: 300 });
                dropdown.open = true;
                expect(dropdown.classList.contains('is-above')).toBe(true);

                window.dispatchEvent(new Event('resize'));

                expect(dropdown.classList.contains('is-above')).toBe(true);
            } finally {
                style.remove();
            }
        });

        describe('flip', () => {
            it('is off unless it is turned on: the list stays under the anchor, though there is room above', () => {
                // 40px under the anchor, 330px over it, the list takes 150px.
                const { dropdown } = setup(
                    150,
                    { top: 330, bottom: 360 },
                    400,
                    false
                );

                dropdown.open = true;

                expect(dropdown.flip).toBe(false);
                expect(dropdown.hasAttribute('flip')).toBe(false);
                expect(dropdown.classList.contains('is-above')).toBe(false);
                expect(dropdown.style.top).toBe('360px');
                expect(dropdown.style.bottom).toBe('');
            });

            it('is the flip attribute, in both directions', () => {
                const dropdown = create();

                dropdown.flip = true;
                expect(dropdown.hasAttribute('flip')).toBe(true);

                dropdown.flip = false;
                expect(dropdown.hasAttribute('flip')).toBe(false);

                dropdown.setAttribute('flip', '');
                expect(dropdown.flip).toBe(true);

                dropdown.removeAttribute('flip');
                expect(dropdown.flip).toBe(false);
            });

            it('can be turned on in the markup', () => {
                viewportHeight(400);
                const dropdown = create(ITEMS, { flip: '' });
                listHeight(dropdown, 150);
                dropdown.anchor = anchorAt({
                    left: 12,
                    width: 200,
                    top: 330,
                    bottom: 360,
                }).anchor;

                dropdown.open = true;

                expect(dropdown.flip).toBe(true);
                expect(dropdown.classList.contains('is-above')).toBe(true);
            });

            it('keeps the list under the anchor, wherever the anchor moves', () => {
                const { dropdown, box } = setup(
                    150,
                    { top: 100, bottom: 130 },
                    400,
                    false
                );
                dropdown.open = true;

                box.top = 330;
                box.bottom = 360;
                window.dispatchEvent(new Event('resize'));

                expect(dropdown.classList.contains('is-above')).toBe(false);
                expect(dropdown.style.top).toBe('360px');
            });

            it('puts the list under the anchor when it is turned off while it is above', () => {
                const { dropdown } = setup(150, { top: 330, bottom: 360 });
                dropdown.open = true;
                expect(dropdown.classList.contains('is-above')).toBe(true);

                dropdown.flip = false;

                expect(dropdown.classList.contains('is-above')).toBe(false);
                expect(dropdown.style.top).toBe('360px');
                expect(dropdown.style.bottom).toBe('');
            });

            it('puts the list under the anchor when the attribute is removed while it is above', () => {
                const { dropdown } = setup(150, { top: 330, bottom: 360 });
                dropdown.open = true;

                dropdown.removeAttribute('flip');

                expect(dropdown.classList.contains('is-above')).toBe(false);
                expect(dropdown.style.top).toBe('360px');
            });

            it('puts the list above the anchor when it is turned on while it does not fit under it', () => {
                const { dropdown } = setup(
                    150,
                    { top: 330, bottom: 360 },
                    400,
                    false
                );
                dropdown.open = true;
                expect(dropdown.classList.contains('is-above')).toBe(false);

                dropdown.flip = true;

                expect(dropdown.classList.contains('is-above')).toBe(true);
                expect(dropdown.style.bottom).toBe('70px');
            });

            it('can be turned on and off again before the list is open', () => {
                const { dropdown } = setup(150, { top: 330, bottom: 360 });
                dropdown.flip = false;

                dropdown.open = true;

                expect(dropdown.classList.contains('is-above')).toBe(false);
            });
        });

        it('follows the anchor while it is above it', () => {
            const { dropdown, box } = setup(150, { top: 330, bottom: 360 });
            dropdown.open = true;

            box.top = 320;
            box.bottom = 350;
            window.dispatchEvent(new Event('resize'));

            expect(dropdown.classList.contains('is-above')).toBe(true);
            expect(dropdown.style.bottom).toBe('80px');
        });

        it('changes side when the anchor moves, whichever way it moves', () => {
            const { dropdown, box } = setup(150, { top: 330, bottom: 360 });
            dropdown.open = true;
            expect(dropdown.classList.contains('is-above')).toBe(true);

            box.top = 100;
            box.bottom = 130;
            document.body.dispatchEvent(new Event('scroll', { bubbles: true }));
            expect(dropdown.classList.contains('is-above')).toBe(false);
            expect(dropdown.style.top).toBe('130px');
            expect(dropdown.style.bottom).toBe('');

            box.top = 330;
            box.bottom = 360;
            document.body.dispatchEvent(new Event('scroll', { bubbles: true }));
            expect(dropdown.classList.contains('is-above')).toBe(true);
            expect(dropdown.style.top).toBe('auto');
            expect(dropdown.style.bottom).toBe('70px');
        });

        it('decides again when what the list shows changes its height', () => {
            // 70px under the anchor: 50px fit there, 120px do not.
            const { dropdown, size } = setup(50, { top: 300, bottom: 330 });
            dropdown.open = true;
            expect(dropdown.classList.contains('is-above')).toBe(false);

            size.height = 120;
            dropdown.items = [...ITEMS, 'Lakes'];

            expect(dropdown.classList.contains('is-above')).toBe(true);
        });

        it('decides again every time it opens', () => {
            const { dropdown, box } = setup(150, { top: 330, bottom: 360 });
            dropdown.open = true;
            dropdown.open = false;

            box.top = 100;
            box.bottom = 130;
            dropdown.open = true;

            expect(dropdown.classList.contains('is-above')).toBe(false);
            expect(dropdown.style.top).toBe('130px');
            expect(dropdown.style.bottom).toBe('');
        });
    });

    describe('top layer', () => {
        const stubPopover = () => {
            const show = vi.fn();
            const hide = vi.fn();
            Object.defineProperty(HTMLElement.prototype, 'showPopover', {
                value: show,
                configurable: true,
                writable: true,
            });
            Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
                value: hide,
                configurable: true,
                writable: true,
            });
            return { show, hide };
        };

        it('enters the top layer once when it is shown, and leaves it when it is hidden', () => {
            const { show, hide } = stubPopover();
            const dropdown = create();

            dropdown.open = true;
            dropdown.items = ['Parks', 'Lakes']; // still shown: no second call
            expect(show).toHaveBeenCalledTimes(1);
            expect(hide).not.toHaveBeenCalled();

            dropdown.open = false;
            expect(hide).toHaveBeenCalledTimes(1);

            dropdown.open = false;
            expect(hide).toHaveBeenCalledTimes(1);
        });

        it('does not enter the top layer when it has nothing to show', () => {
            const { show } = stubPopover();
            const dropdown = create([]);

            dropdown.open = true;

            expect(show).not.toHaveBeenCalled();
        });

        it('enters the top layer again when it is added to the page again', () => {
            const { show, hide } = stubPopover();
            const dropdown = create();
            dropdown.open = true;

            dropdown.remove();
            expect(hide).not.toHaveBeenCalled(); // removed, it leaves by itself
            expect(dropdown.classList.contains('is-shown')).toBe(false);

            document.body.append(dropdown);
            expect(show).toHaveBeenCalledTimes(2);
            expect(dropdown.classList.contains('is-shown')).toBe(true);
        });

        it('works in a browser with no popovers', () => {
            const dropdown = create();

            dropdown.open = true;
            expect(dropdown.classList.contains('is-shown')).toBe(true);

            dropdown.open = false;
            expect(dropdown.classList.contains('is-shown')).toBe(false);
        });
    });

    describe('message', () => {
        const message = (dropdown: Dropdown<string>): HTMLElement =>
            dropdown.querySelector<HTMLElement>('.dropdown__message')!;

        it('has none to begin with: the list is what is shown', () => {
            const dropdown = create();

            expect(dropdown.message).toBe('');
            expect(message(dropdown).hidden).toBe(true);
            expect(dropdown.elems.list.hidden).toBe(false);
        });

        it('shows its text in place of the list', () => {
            const dropdown = create();

            dropdown.message = 'No matches';

            expect(dropdown.message).toBe('No matches');
            expect(message(dropdown).hidden).toBe(false);
            expect(message(dropdown).textContent).toBe('No matches');
            expect(dropdown.elems.list.hidden).toBe(true);
        });

        it('shows the list again when it is cleared', () => {
            const dropdown = create();
            dropdown.message = 'Searching';

            dropdown.message = '';

            expect(message(dropdown).hidden).toBe(true);
            expect(dropdown.elems.list.hidden).toBe(false);
        });

        it('is text, never HTML', () => {
            const dropdown = create();

            dropdown.message = '<b>No</b> matches';

            expect(message(dropdown).querySelector('b')).toBeNull();
            expect(message(dropdown).textContent).toBe('<b>No</b> matches');
        });

        it('does not take the focus from the owner when it is pressed', () => {
            const dropdown = create();
            dropdown.message = 'Searching';
            const press = new MouseEvent('mousedown', {
                bubbles: true,
                cancelable: true,
            });

            message(dropdown).dispatchEvent(press);

            expect(press.defaultPrevented).toBe(true);
        });

        it('is on the screen when it is open, even with no items', () => {
            const dropdown = create([]);
            dropdown.open = true;
            expect(dropdown.classList.contains('is-shown')).toBe(false);

            dropdown.message = 'No matches';
            expect(dropdown.classList.contains('is-shown')).toBe(true);

            dropdown.message = '';
            expect(dropdown.classList.contains('is-shown')).toBe(false);
        });

        it('is not on the screen while the dropdown is closed', () => {
            const dropdown = create([]);

            dropdown.message = 'No matches';

            expect(dropdown.classList.contains('is-shown')).toBe(false);
        });

        it('enters the top layer, and leaves it, as the list does', () => {
            const show = vi.fn();
            const hide = vi.fn();
            Object.defineProperty(HTMLElement.prototype, 'showPopover', {
                value: show,
                configurable: true,
                writable: true,
            });
            Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
                value: hide,
                configurable: true,
                writable: true,
            });
            const dropdown = create([]);
            dropdown.open = true;

            dropdown.message = 'Searching';
            expect(show).toHaveBeenCalledTimes(1);

            dropdown.message = '';
            expect(hide).toHaveBeenCalledTimes(1);
        });

        it('can be set before the dropdown is in the page', () => {
            const dropdown = new Dropdown<string>();
            dropdown.message = 'Searching';
            dropdown.open = true;

            document.body.append(dropdown);

            expect(message(dropdown).textContent).toBe('Searching');
            expect(dropdown.elems.list.hidden).toBe(true);
            expect(dropdown.classList.contains('is-shown')).toBe(true);
        });
    });

    describe('removal', () => {
        it('stops following the anchor when it leaves the page', () => {
            const dropdown = create();
            const { anchor, box } = anchorAt({
                bottom: 40,
                left: 12,
                width: 200,
            });
            dropdown.anchor = anchor;
            dropdown.open = true;
            const [observer] = FakeResizeObserver.instances;

            dropdown.remove();
            box.bottom = 99;
            window.dispatchEvent(new Event('resize'));

            expect(dropdown.style.top).toBe('40px');
            expect(observer.disconnect).toHaveBeenCalled();
        });

        it('follows the anchor again when it comes back open', () => {
            const dropdown = create();
            const { anchor, box } = anchorAt({
                bottom: 40,
                left: 12,
                width: 200,
            });
            dropdown.anchor = anchor;
            dropdown.open = true;
            dropdown.remove();

            box.bottom = 99;
            document.body.append(dropdown);

            expect(dropdown.style.top).toBe('99px');
            window.dispatchEvent(new Event('resize'));
            box.bottom = 120;
            window.dispatchEvent(new Event('resize'));
            expect(dropdown.style.top).toBe('120px');
        });
    });
});
