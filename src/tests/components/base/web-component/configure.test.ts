// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebComponent } from '@/components';
import { Button } from '@/ui/buttons';
import { Dropdown } from '@/ui/dropdown/dropdown';
import { NestedList } from '@/ui/nestedList';
import { Popup } from '@/ui/popup/popup';
import { Select, Typeahead } from '@/ui/combobox';
import { Switch } from '@/ui/switch/switch';

afterEach(() => {
    document.body.replaceChildren();
});

describe('WebComponent.configure', () => {
    it('sets several properties and returns the component', () => {
        const button = new Button();

        const returned = button.configure({
            icon: 'fa-solid fa-house',
            title: 'Home',
            text: 'Go home',
        });

        expect(returned).toBe(button);
        expect(button.icon).toBe('fa-solid fa-house');
        expect(button.title).toBe('Home');
        expect(button.text).toBe('Go home');
    });

    it('sets what every element has: id, class name and hidden', () => {
        const button = new Button().configure({
            id: 'home',
            className: 'tool',
            hidden: true,
        });

        expect(button.id).toBe('home');
        expect(button.className).toBe('tool');
        expect(button.hidden).toBe(true);
    });

    it('makes the same assignments as the properties: the setters run', () => {
        const toggle = new Switch().configure({ checked: true, text: 'Layer' });
        document.body.append(toggle);

        expect(toggle.hasAttribute('checked')).toBe(true);
        expect(toggle.elems.control.checked).toBe(true);
        expect(toggle.elems.control.closest('label')?.textContent).toContain(
            'Layer'
        );
    });

    it('can be chained, and can be called again', () => {
        const button = new Button()
            .configure({ title: 'One' })
            .configure({ icon: 'fa-solid fa-house' })
            .configure({ title: 'Two' });

        expect(button.title).toBe('Two');
        expect(button.icon).toBe('fa-solid fa-house');
    });

    it('skips a value that is undefined, and sets null', () => {
        const popup = new Popup();
        const map = document.createElement('div');
        popup.configure({ boundary: map });

        popup.configure({ boundary: undefined, label: undefined });
        expect(popup.boundary).toBe(map);
        expect(popup.hasAttribute('label')).toBe(false);

        popup.configure({ boundary: null });
        expect(popup.boundary).toBeNull();
    });

    it('does not set a name that is not a property, and warns in development', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const button = new Button();

        // @ts-expect-error the types reject it; this is what plain JavaScript does.
        button.configure({ colour: 'red', title: 'Home' });

        expect('colour' in button).toBe(false);
        expect(button.title).toBe('Home');
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('colour');
        warn.mockRestore();
    });

    it('does nothing for no properties', () => {
        const button = new Button();
        button.title = 'Kept';

        expect(button.configure({})).toBe(button);
        expect(button.title).toBe('Kept');
    });

    describe('order', () => {
        const rivers = { id: 'rivers', name: 'Rivers' };
        const lakes = { id: 'lakes', name: 'Lakes' };

        it('sets them in the order of the object', () => {
            const order: string[] = [];
            const button = new Button();
            Object.defineProperty(button, 'icon', {
                set: () => order.push('icon'),
            });
            Object.defineProperty(button, 'text', {
                set: () => order.push('text'),
            });

            button.configure({ text: 'a', icon: 'b' });

            expect(order).toEqual(['text', 'icon']);
        });

        it('sets the ones a component lists as last after the rest, in the order of its list', () => {
            const order: string[] = [];
            class Ordered extends WebComponent {
                protected override readonly configureLast = ['b', 'a'];
                set a(_: number) {
                    order.push('a');
                }
                set b(_: number) {
                    order.push('b');
                }
                set c(_: number) {
                    order.push('c');
                }
                set d(_: number) {
                    order.push('d');
                }
            }
            customElements.define('wc-configure-ordered', Ordered);

            new Ordered().configure({ a: 1, c: 1, b: 1, d: 1 });

            expect(order).toEqual(['c', 'd', 'b', 'a']);
        });

        it('keeps the value of a select whichever comes first, the items or the value', () => {
            const valueFirst = new Select<typeof rivers>().configure({
                value: lakes,
                items: [rivers, lakes],
            });
            const itemsFirst = new Select<typeof rivers>().configure({
                items: [rivers, lakes],
                value: lakes,
            });

            expect(valueFirst.value).toBe(lakes);
            expect(itemsFirst.value).toBe(lakes);
        });

        it('shows the label of a typeahead value whichever comes first, the label or the value', () => {
            const typeahead = new Typeahead<typeof rivers>().configure({
                value: rivers,
                itemLabel: (place) => place.name,
            });
            document.body.append(typeahead);

            expect(typeahead.elems.input.value).toBe('Rivers');
        });

        it('expands the groups of a nested list whichever comes first, the groups or the items', () => {
            const list = new NestedList().configure({
                expandedIds: ['water'],
                items: [{ id: 'water', label: 'Water', children: [] }],
            });

            expect(list.expandedIds).toEqual(['water']);
        });
    });

    describe('what cannot be set', () => {
        it('throws for a read-only property, as an assignment does', () => {
            const dropdown = new Dropdown();

            // @ts-expect-error `listId` has no setter.
            expect(() => dropdown.configure({ listId: 'list' })).toThrow(
                TypeError
            );
        });

        it('throws for what WebComponent itself has', () => {
            const button = new Button();

            // @ts-expect-error `rendered` is not a property to configure.
            expect(() => button.configure({ rendered: true })).toThrow(
                TypeError
            );
        });
    });
});

/**
 * What the types accept and reject. It never runs: `tsc` checks it, and an
 * `@ts-expect-error` that does not find an error is an error itself.
 */
const typeChecks = (
    button: Button,
    select: Select<string>,
    typeahead: Typeahead<string>
): void => {
    button.configure({
        icon: 'fa-solid fa-house',
        title: 'Home',
        hidden: true,
    });
    select.configure({ items: ['a', 'b'], value: 'a', flip: true });

    // The item is a string: no annotation needed.
    select.configure({ renderItem: (item) => item.toUpperCase() });
    typeahead.configure({
        source: async (query) => [query],
        itemLabel: (item) => item.toUpperCase(),
    });

    // @ts-expect-error not a property of a button.
    button.configure({ colour: 'red' });
    // @ts-expect-error the icon is text.
    button.configure({ icon: 3 });
    // @ts-expect-error the value is one of the items, which are strings.
    select.configure({ value: 3 });
    // @ts-expect-error `elems` is of the base, and read-only.
    button.configure({ elems: {} });
};
void typeChecks;
