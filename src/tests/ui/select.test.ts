// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Dropdown } from '@/ui/dropdown';
import { Select } from '@/ui/select/select';
import type { SelectValueChangeDetail } from '@/ui/select';

const ITEMS = ['Roads', 'Rivers', 'Buildings'];

/** A select in the page, with `items` and the attributes given. */
const create = (
    items: string[] = ITEMS,
    attrs: Record<string, string> = {}
): Select<string> => {
    const element = new Select<string>();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    element.items = items;
    return document.body.appendChild(element);
};

/** The dropdown inside the select. */
const dropdownOf = (select: Select<string>): Dropdown<string> =>
    select.querySelector('dropdown-component') as Dropdown<string>;

/** The options of the list. */
const options = (select: Select<string>): HTMLElement[] =>
    Array.from(select.querySelectorAll<HTMLElement>('[role=option]'));

/** Presses a key in the field and returns the event, to see what became of it. */
const press = (select: Select<string>, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
    });
    select.elems.input.dispatchEvent(event);
    return event;
};

/** Whether the list is on the screen. */
const isOpen = (select: Select<string>): boolean =>
    dropdownOf(select).classList.contains('is-shown');

/** Listens to `valuechange` and returns what it hears. */
const listen = (
    select: Select<string>
): ReturnType<
    typeof vi.fn<(detail: SelectValueChangeDetail<string>) => void>
> => {
    const heard = vi.fn<(detail: SelectValueChangeDetail<string>) => void>();
    select.addEventListener('valuechange', (event) =>
        heard((event as CustomEvent<SelectValueChangeDetail<string>>).detail)
    );
    return heard;
};

afterEach(() => {
    document.body.replaceChildren();
    Reflect.deleteProperty(document.documentElement, 'clientHeight');
});

describe('Select', () => {
    describe('render', () => {
        it('renders a text field that cannot be typed in, as a combobox for a list', () => {
            const select = create();
            const { input } = select.elems;

            expect(select.classList.contains('select-component')).toBe(true);
            expect(input.type).toBe('text');
            expect(input.readOnly).toBe(true);
            expect(input.getAttribute('role')).toBe('combobox');
            expect(input.getAttribute('aria-haspopup')).toBe('listbox');
            expect(input.getAttribute('aria-expanded')).toBe('false');
            expect(input.getAttribute('aria-controls')).toBe(
                dropdownOf(select).listId
            );
        });

        it('has the dropdown inside, under the field', () => {
            const select = create();

            expect(select.elems.field.contains(dropdownOf(select))).toBe(true);
            expect(dropdownOf(select).anchor).toBe(select.elems.field);
        });

        it('shows the placeholder, and names the field and the list', () => {
            const select = create(ITEMS, {
                placeholder: 'Choose a layer',
                label: 'Layer',
            });
            const { input } = select.elems;

            expect(input.placeholder).toBe('Choose a layer');
            expect(input.getAttribute('aria-label')).toBe('Layer');
            expect(dropdownOf(select).label).toBe('Layer');

            select.label = '';
            expect(input.hasAttribute('aria-label')).toBe(false);

            select.placeholder = 'Pick one';
            expect(input.placeholder).toBe('Pick one');
        });

        it('works with the properties set before it is in the page', () => {
            const select = new Select<string>();
            select.items = ITEMS;
            select.value = 'Rivers';
            select.placeholder = 'Choose';
            select.disabled = true;

            document.body.append(select);

            expect(select.elems.input.value).toBe('Rivers');
            expect(select.elems.input.placeholder).toBe('Choose');
            expect(select.elems.input.disabled).toBe(true);
        });

        it('focuses the field', () => {
            const select = create();

            select.focus();

            expect(document.activeElement).toBe(select.elems.input);
        });
    });

    describe('items and value', () => {
        it('shows the text of the value, and nothing with no value', () => {
            const select = create();
            expect(select.elems.input.value).toBe('');

            select.value = 'Rivers';
            expect(select.elems.input.value).toBe('Rivers');

            select.value = undefined;
            expect(select.elems.input.value).toBe('');
        });

        it('shows the value with `itemLabel`, and follows it when it changes', () => {
            const select = new Select<{ name: string }>();
            const roads = { name: 'Roads' };
            select.items = [roads, { name: 'Rivers' }];
            select.value = roads;
            document.body.append(select);
            expect(select.elems.input.value).toBe('[object Object]');

            select.itemLabel = (layer) => layer.name;

            expect(select.elems.input.value).toBe('Roads');
        });

        it('has no value when it is not one of the items', () => {
            const select = create();

            select.value = 'Parks';

            expect(select.value).toBeUndefined();
            expect(select.elems.input.value).toBe('');
        });

        it('finds the value by the object, not by what is in it', () => {
            const roads = { name: 'Roads' };
            const select = new Select<{ name: string }>();
            select.itemLabel = (layer) => layer.name;
            select.items = [roads];
            document.body.append(select);

            select.value = { name: 'Roads' };
            expect(select.value).toBeUndefined();

            select.value = roads;
            expect(select.value).toBe(roads);
        });

        it('keeps the value when the new items have it, and loses it when they do not', () => {
            const select = create();
            select.value = 'Rivers';

            select.items = ['Rivers', 'Parks'];
            expect(select.value).toBe('Rivers');
            expect(select.elems.input.value).toBe('Rivers');

            select.items = ['Parks'];
            expect(select.value).toBeUndefined();
            expect(select.elems.input.value).toBe('');
        });

        it('shows the value as selected in the list', () => {
            const select = create();

            select.value = 'Rivers';

            expect(
                options(select).map((o) => o.getAttribute('aria-selected'))
            ).toEqual(['false', 'true', 'false']);
        });

        it('does not dispatch anything when the value is set by the page', () => {
            const select = create();
            const heard = listen(select);

            select.value = 'Rivers';

            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('adding and removing items', () => {
        it('adds an item at the end, or where it is told', () => {
            const select = create(['Roads', 'Rivers']);

            select.addItem('Parks');
            expect(select.items).toEqual(['Roads', 'Rivers', 'Parks']);

            select.addItem('Lakes', 1);
            expect(select.items).toEqual(['Roads', 'Lakes', 'Rivers', 'Parks']);
            expect(options(select).map((o) => o.textContent)).toEqual([
                'Roads',
                'Lakes',
                'Rivers',
                'Parks',
            ]);
        });

        it('adds to a select that had no items', () => {
            const select = create([]);

            select.addItem('Roads');

            expect(options(select)).toHaveLength(1);
        });

        it('removes an item', () => {
            const select = create();

            select.removeItem('Rivers');

            expect(select.items).toEqual(['Roads', 'Buildings']);
            expect(options(select).map((o) => o.textContent)).toEqual([
                'Roads',
                'Buildings',
            ]);
        });

        it('has no value when the value is removed, and says nothing', () => {
            const select = create();
            select.value = 'Rivers';
            const heard = listen(select);

            select.removeItem('Rivers');

            expect(select.value).toBeUndefined();
            expect(select.elems.input.value).toBe('');
            expect(heard).not.toHaveBeenCalled();
        });

        it('keeps the value when another item is removed', () => {
            const select = create();
            select.value = 'Rivers';

            select.removeItem('Roads');

            expect(select.value).toBe('Rivers');
            expect(select.elems.input.value).toBe('Rivers');
        });

        it('does nothing when the item to remove is not there', () => {
            const select = create();

            select.removeItem('Parks');

            expect(select.items).toEqual(ITEMS);
        });

        it('does not change the array it was given', () => {
            const items = ['Roads'];
            const select = create(items);

            select.addItem('Rivers');

            expect(items).toEqual(['Roads']);
        });
    });

    describe('opening and closing', () => {
        it('opens with a click on the field, and closes with another', () => {
            const select = create();
            const { input } = select.elems;

            input.click();
            expect(isOpen(select)).toBe(true);
            expect(input.getAttribute('aria-expanded')).toBe('true');
            expect(select.classList.contains('is-open')).toBe(true);

            input.click();
            expect(isOpen(select)).toBe(false);
            expect(input.getAttribute('aria-expanded')).toBe('false');
            expect(select.classList.contains('is-open')).toBe(false);
        });

        it('closes when the field loses the focus', () => {
            const select = create();
            select.elems.input.click();

            select.elems.input.dispatchEvent(new FocusEvent('blur'));

            expect(isOpen(select)).toBe(false);
            expect(select.elems.input.getAttribute('aria-expanded')).toBe(
                'false'
            );
        });

        it('does not open with no items, and is not expanded', () => {
            const select = create([]);

            select.elems.input.click();
            press(select, 'ArrowDown');

            expect(dropdownOf(select).open).toBe(false);
            expect(select.elems.input.getAttribute('aria-expanded')).toBe(
                'false'
            );
        });

        it('stops being expanded when the items run out while it is open', () => {
            const select = create(['Roads']);
            select.elems.input.click();
            expect(select.elems.input.getAttribute('aria-expanded')).toBe(
                'true'
            );

            select.removeItem('Roads');

            expect(select.elems.input.getAttribute('aria-expanded')).toBe(
                'false'
            );
            expect(isOpen(select)).toBe(false);
        });

        it('is not made inert when it is disabled: its field is, and still announced', () => {
            const select = create(ITEMS, { disabled: '' });

            expect(select.elems.input.disabled).toBe(true);
            expect(select.hasAttribute('inert')).toBe(false);
        });

        it('does not open when it is disabled, and closes if it becomes disabled', () => {
            const select = create(ITEMS, { disabled: '' });
            expect(select.elems.input.disabled).toBe(true);

            press(select, 'ArrowDown');
            expect(dropdownOf(select).open).toBe(false);

            select.disabled = false;
            select.elems.input.click();
            expect(isOpen(select)).toBe(true);

            select.disabled = true;
            expect(isOpen(select)).toBe(false);
            expect(select.elems.input.getAttribute('aria-expanded')).toBe(
                'false'
            );
        });

        it('opens on the value', () => {
            const select = create();
            select.value = 'Buildings';

            select.elems.input.click();

            expect(dropdownOf(select).activeItem).toBe('Buildings');
            expect(
                select.elems.input.getAttribute('aria-activedescendant')
            ).toBe(options(select)[2].id);
        });

        it('opens with none active when there is no value', () => {
            const select = create();

            select.elems.input.click();

            expect(dropdownOf(select).activeIndex).toBe(-1);
            expect(
                select.elems.input.hasAttribute('aria-activedescendant')
            ).toBe(false);
        });

        it('does not keep pointing to an item when it is closed', () => {
            const select = create();
            select.value = 'Rivers';
            select.elems.input.click();
            expect(
                select.elems.input.hasAttribute('aria-activedescendant')
            ).toBe(true);

            select.elems.input.click();

            expect(
                select.elems.input.hasAttribute('aria-activedescendant')
            ).toBe(false);
        });
    });

    describe('keyboard', () => {
        it('opens with the down arrow, the up arrow, Enter and Space, and prevents what they do', () => {
            for (const key of ['ArrowDown', 'ArrowUp', 'Enter', ' ']) {
                const select = create();

                const event = press(select, key);

                expect(isOpen(select), key).toBe(true);
                expect(event.defaultPrevented, key).toBe(true);
                select.remove();
            }
        });

        it('moves through the items with the arrows, and follows the active one', () => {
            const select = create();
            select.elems.input.click();

            press(select, 'ArrowDown');
            expect(dropdownOf(select).activeItem).toBe('Roads');
            expect(
                select.elems.input.getAttribute('aria-activedescendant')
            ).toBe(options(select)[0].id);

            press(select, 'ArrowDown');
            expect(dropdownOf(select).activeItem).toBe('Rivers');

            press(select, 'ArrowUp');
            press(select, 'ArrowUp');
            expect(dropdownOf(select).activeItem).toBe('Buildings'); // wraps
            expect(
                select.elems.input.getAttribute('aria-activedescendant')
            ).toBe(options(select)[2].id);
        });

        it('picks the active item with Enter or Space, and closes', () => {
            for (const key of ['Enter', ' ']) {
                const select = create();
                const heard = listen(select);
                select.elems.input.click();
                press(select, 'ArrowDown');
                press(select, 'ArrowDown');

                press(select, key);

                expect(select.value, key).toBe('Rivers');
                expect(select.elems.input.value, key).toBe('Rivers');
                expect(heard, key).toHaveBeenCalledWith({ value: 'Rivers' });
                expect(isOpen(select), key).toBe(false);
                select.remove();
            }
        });

        it('closes with Enter when no item is active, and picks nothing', () => {
            const select = create();
            const heard = listen(select);
            select.elems.input.click();

            press(select, 'Enter');

            expect(isOpen(select)).toBe(false);
            expect(select.value).toBeUndefined();
            expect(heard).not.toHaveBeenCalled();
        });

        it('closes with Escape, and keeps it from closing what the select is in', () => {
            const select = create();
            const outside = vi.fn();
            document.body.addEventListener('keydown', outside);
            select.elems.input.click();

            const event = press(select, 'Escape');

            expect(isOpen(select)).toBe(false);
            expect(event.defaultPrevented).toBe(true);
            expect(outside).not.toHaveBeenCalled();
        });

        it('lets Escape go on when the list is closed', () => {
            const select = create();
            const outside = vi.fn();
            document.body.addEventListener('keydown', outside);

            const event = press(select, 'Escape');

            expect(event.defaultPrevented).toBe(false);
            expect(outside).toHaveBeenCalledTimes(1);
        });

        it('lets the other keys alone', () => {
            const select = create();

            const event = press(select, 'a');

            expect(event.defaultPrevented).toBe(false);
            expect(isOpen(select)).toBe(false);
        });

        it('does nothing with the keys when it is disabled', () => {
            const select = create(ITEMS, { disabled: '' });

            const event = press(select, 'Enter');

            expect(event.defaultPrevented).toBe(false);
            expect(dropdownOf(select).open).toBe(false);
        });
    });

    describe('picking', () => {
        it('picks an item with a click: it is the value, the field shows it, and the list closes', () => {
            const select = create();
            const heard = listen(select);
            select.elems.input.click();

            options(select)[2].click();

            expect(select.value).toBe('Buildings');
            expect(select.elems.input.value).toBe('Buildings');
            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ value: 'Buildings' });
            expect(isOpen(select)).toBe(false);
        });

        it('says nothing when the item picked is the value already, and closes', () => {
            const select = create();
            select.value = 'Rivers';
            const heard = listen(select);
            select.elems.input.click();

            options(select)[1].click();

            expect(heard).not.toHaveBeenCalled();
            expect(select.value).toBe('Rivers');
            expect(isOpen(select)).toBe(false);
        });

        it('bubbles `valuechange`, and keeps the dropdown events inside', () => {
            const select = create();
            const onPage = vi.fn();
            document.body.addEventListener('valuechange', onPage);
            document.body.addEventListener('itemselect', onPage);
            document.body.addEventListener('activechange', onPage);
            select.elems.input.click();

            press(select, 'ArrowDown');
            options(select)[0].click();

            expect(onPage).toHaveBeenCalledTimes(1);
            expect(onPage.mock.calls[0][0].type).toBe('valuechange');
        });

        it('shows the list with `renderItem`, and the field with `itemLabel`', () => {
            const select = new Select<{ name: string }>();
            select.itemLabel = (layer) => layer.name;
            select.renderItem = (layer) => {
                const row = document.createElement('b');
                row.textContent = layer.name.toUpperCase();
                return row;
            };
            const roads = { name: 'Roads' };
            select.items = [roads];
            select.value = roads;
            document.body.append(select);

            expect(select.querySelector('[role=option] b')?.textContent).toBe(
                'ROADS'
            );
            expect(select.elems.input.value).toBe('Roads');

            select.renderItem = null;
            expect(select.querySelector('[role=option] b')).toBeNull();
            expect(select.querySelector('[role=option]')?.textContent).toBe(
                'Roads'
            );
        });

        it('draws the list with `itemLabel` when it has no `renderItem`', () => {
            const select = new Select<{ name: string }>();
            select.items = [{ name: 'Roads' }];
            document.body.append(select);

            select.itemLabel = (layer) => layer.name;

            expect(select.querySelector('[role=option]')?.textContent).toBe(
                'Roads'
            );
        });
    });

    describe('disabled items', () => {
        const withParksDisabled = (): Select<string> => {
            const select = create(['Roads', 'Parks', 'Rivers']);
            select.isItemDisabled = (item) => item === 'Parks';
            return select;
        };

        it('are in the list, but are not picked by a click, and the list stays open', () => {
            const select = withParksDisabled();
            const heard = listen(select);
            select.elems.input.click();

            options(select)[1].click();

            expect(options(select)[1].getAttribute('aria-disabled')).toBe(
                'true'
            );
            expect(heard).not.toHaveBeenCalled();
            expect(select.value).toBeUndefined();
            expect(isOpen(select)).toBe(true);
        });

        it('are reached by the keys, but Enter does not pick them', () => {
            const select = withParksDisabled();
            const heard = listen(select);
            select.elems.input.click();

            press(select, 'ArrowDown');
            press(select, 'ArrowDown');
            expect(dropdownOf(select).activeItem).toBe('Parks');
            expect(
                select.elems.input.getAttribute('aria-activedescendant')
            ).toBe(options(select)[1].id);

            press(select, 'Enter');

            expect(heard).not.toHaveBeenCalled();
            expect(select.value).toBeUndefined();
            expect(isOpen(select)).toBe(true);
            expect(select.isItemDisabled('Parks')).toBe(true);
        });

        it('leave the next item free to be picked', () => {
            const select = withParksDisabled();
            const heard = listen(select);
            select.elems.input.click();

            press(select, 'ArrowDown');
            press(select, 'ArrowDown');
            press(select, 'Enter');
            press(select, 'ArrowDown');
            press(select, 'Enter');

            expect(select.value).toBe('Rivers');
            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ value: 'Rivers' });
        });
    });

    describe('items that cannot be selected', () => {
        const ITEMS_BY_GROUP = ['Transport', 'Roads', 'Water', 'Rivers'];
        const withHeadings = (): Select<string> => {
            const select = create(ITEMS_BY_GROUP);
            select.isItemSelectable = (item) =>
                item !== 'Transport' && item !== 'Water';
            return select;
        };

        it('are in the list as text, and are not picked by a click', () => {
            const select = withHeadings();
            const heard = listen(select);
            select.elems.input.click();

            // Every row of the list, the heading included: it is not an option.
            const rows = Array.from(
                select.querySelectorAll<HTMLElement>('.dropdown__option')
            );
            rows[0].click();

            expect(rows[0].getAttribute('role')).toBe('presentation');
            expect(options(select)).toHaveLength(2);
            expect(heard).not.toHaveBeenCalled();
            expect(select.value).toBeUndefined();
            expect(isOpen(select)).toBe(true);
        });

        it('are skipped by the keys', () => {
            const select = withHeadings();
            select.elems.input.click();

            const visited = [];
            for (let step = 0; step < 3; step++) {
                press(select, 'ArrowDown');
                visited.push(dropdownOf(select).activeItem);
            }

            expect(visited).toEqual(['Roads', 'Rivers', 'Roads']);
            expect(select.isItemSelectable('Water')).toBe(false);
        });

        it('head a group of the items after them, for a screen reader', () => {
            const select = withHeadings();

            const groups = Array.from(
                select.querySelectorAll<HTMLElement>('[role=group]')
            );

            expect(groups).toHaveLength(2);
            expect(groups.map((g) => g.textContent)).toEqual([
                'TransportRoads',
                'WaterRivers',
            ]);
            expect(
                document.getElementById(
                    groups[0].getAttribute('aria-labelledby') ?? ''
                )?.textContent
            ).toBe('Transport');
        });

        it('are never the value', () => {
            const select = withHeadings();

            select.value = 'Water';

            expect(select.value).toBeUndefined();
            expect(select.elems.input.value).toBe('');
        });

        it('leave no value when the value stops being one that can be chosen', () => {
            const select = create(ITEMS_BY_GROUP);
            select.value = 'Roads';
            const heard = listen(select);

            select.isItemSelectable = (item) => item !== 'Roads';

            expect(select.value).toBeUndefined();
            expect(select.elems.input.value).toBe('');
            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('flip', () => {
        /**
         * A select low in a short viewport: 40px under its field, 330px over
         * it, and the list takes 150px. jsdom has no layout, so it is said.
         */
        const lowInTheViewport = (
            attrs: Record<string, string> = {}
        ): Select<string> => {
            Object.defineProperty(document.documentElement, 'clientHeight', {
                configurable: true,
                value: 400,
            });
            const select = create(ITEMS, attrs);
            select.elems.field.getBoundingClientRect = () =>
                ({ top: 330, bottom: 360, left: 0, width: 200 }) as DOMRect;
            Object.defineProperty(dropdownOf(select), 'offsetHeight', {
                configurable: true,
                value: 150,
            });
            return select;
        };

        it('is off by default: the list stays under the field, though there is room above', () => {
            const select = lowInTheViewport();

            press(select, 'ArrowDown');

            expect(select.flip).toBe(false);
            expect(select.hasAttribute('flip')).toBe(false);
            expect(dropdownOf(select).flip).toBe(false);
            expect(dropdownOf(select).classList.contains('is-above')).toBe(
                false
            );
            expect(dropdownOf(select).style.top).toBe('360px');
        });

        it('goes above the field when it is on and the list does not fit under it', () => {
            const select = lowInTheViewport();
            select.flip = true;

            press(select, 'ArrowDown');

            expect(select.flip).toBe(true);
            expect(dropdownOf(select).flip).toBe(true);
            expect(dropdownOf(select).classList.contains('is-above')).toBe(
                true
            );
        });

        it('is the flip attribute, which can be in the markup', () => {
            const select = lowInTheViewport({ flip: '' });

            press(select, 'ArrowDown');

            expect(select.flip).toBe(true);
            expect(dropdownOf(select).classList.contains('is-above')).toBe(
                true
            );

            select.flip = false;
            expect(select.hasAttribute('flip')).toBe(false);
        });

        it('puts the list where it goes when it changes while it is open', () => {
            const select = lowInTheViewport();
            press(select, 'ArrowDown');
            expect(dropdownOf(select).classList.contains('is-above')).toBe(
                false
            );

            select.flip = true;
            expect(dropdownOf(select).classList.contains('is-above')).toBe(
                true
            );

            select.removeAttribute('flip');
            expect(dropdownOf(select).classList.contains('is-above')).toBe(
                false
            );
        });
    });
});
