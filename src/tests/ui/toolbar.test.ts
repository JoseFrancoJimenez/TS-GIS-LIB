// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Toolbar } from '@/ui/toolbar';
import { Button } from '@/ui/buttons';

const button = (title: string, disabled = false): Button => {
    const element = new Button();
    element.title = title;
    element.disabled = disabled;
    return element;
};

/**
 * An item with a shadow root that delegates focus, such as `ShadowButton`.
 * jsdom does not implement `delegatesFocus`, so the root says it has it and the
 * host sends the focus to the button inside, as the browser does.
 */
class ShadowItem extends HTMLElement {
    constructor() {
        super();
        const root = this.attachShadow({ mode: 'open' });
        Object.defineProperty(root, 'delegatesFocus', { value: true });
        root.innerHTML = '<button type="button">inside</button>';
    }

    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
    }

    override focus(options?: FocusOptions): void {
        this.shadowRoot!.querySelector('button')!.focus(options);
    }
}

customElements.define('toolbar-test-shadow-item', ShadowItem);

const shadowItem = (disabled = false): ShadowItem => {
    const item = new ShadowItem();
    item.disabled = disabled;
    return item;
};

const create = (...items: HTMLElement[]): Toolbar => {
    const toolbar = new Toolbar();
    toolbar.append(...items);
    return document.body.appendChild(toolbar);
};

/** The inner `<button>` of each item, in order. */
const controls = (toolbar: Toolbar): HTMLButtonElement[] =>
    Array.from(toolbar.elems.items.querySelectorAll('button'));

const press = (target: HTMLElement, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
    });
    target.dispatchEvent(event);
    return event;
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('Toolbar', () => {
    describe('render', () => {
        it('moves the host children into the toolbar', () => {
            const first = button('One');
            const toolbar = create(first, button('Two'));

            expect(toolbar.elems.items.children).toHaveLength(2);
            expect(toolbar.elems.items.contains(first)).toBe(true);
        });

        it('adds items with addContent, also before it is connected', () => {
            const toolbar = new Toolbar();
            const early = button('Early');
            toolbar.addContent(early);
            document.body.append(toolbar);
            const late = button('Late');
            toolbar.addContent(late);

            expect([...toolbar.elems.items.children]).toEqual([early, late]);
        });

        it('has the toolbar role and is vertical by default', () => {
            const { items } = create(button('One')).elems;

            expect(items.getAttribute('role')).toBe('toolbar');
            expect(items.getAttribute('aria-orientation')).toBe('vertical');
        });
    });

    describe('orientation and label', () => {
        it('reflects the orientation attribute in aria-orientation', () => {
            const toolbar = create(button('One'));

            toolbar.orientation = 'horizontal';

            expect(toolbar.getAttribute('orientation')).toBe('horizontal');
            expect(toolbar.elems.items.getAttribute('aria-orientation')).toBe(
                'horizontal'
            );
        });

        it('falls back to vertical when the value is not valid', () => {
            const toolbar = create(button('One'));

            toolbar.setAttribute('orientation', 'diagonal');

            expect(toolbar.orientation).toBe('vertical');
            expect(toolbar.elems.items.getAttribute('aria-orientation')).toBe(
                'vertical'
            );
        });

        it('names the toolbar with label, and drops the name when it is cleared', () => {
            const toolbar = create(button('One'));

            toolbar.label = 'Map tools';
            expect(toolbar.elems.items.getAttribute('aria-label')).toBe(
                'Map tools'
            );

            toolbar.removeAttribute('label');
            expect(toolbar.elems.items.hasAttribute('aria-label')).toBe(false);
        });

        it('takes the attributes set before it is connected', () => {
            const toolbar = new Toolbar();
            toolbar.setAttribute('orientation', 'horizontal');
            toolbar.label = 'Early';
            document.body.append(toolbar);

            expect(toolbar.elems.items.getAttribute('aria-orientation')).toBe(
                'horizontal'
            );
            expect(toolbar.elems.items.getAttribute('aria-label')).toBe(
                'Early'
            );
        });
    });

    describe('tab stop', () => {
        it('makes only the first control reachable with Tab', () => {
            const toolbar = create(button('A'), button('B'), button('C'));

            expect(controls(toolbar).map((c) => c.tabIndex)).toEqual([
                0, -1, -1,
            ]);
        });

        it('skips disabled items', () => {
            const toolbar = create(button('A', true), button('B'));

            expect(controls(toolbar)[1].tabIndex).toBe(0);
        });

        it('moves the tab stop to the control that was focused last', () => {
            const toolbar = create(button('A'), button('B'), button('C'));
            const [, second] = controls(toolbar);

            second.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

            expect(controls(toolbar).map((c) => c.tabIndex)).toEqual([
                -1, 0, -1,
            ]);
        });

        it('keeps one tab stop when the active control gets disabled', async () => {
            const toolbar = create(button('A'), button('B'));
            const [first, second] = controls(toolbar);
            first.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

            first.disabled = true;
            await Promise.resolve();

            expect(second.tabIndex).toBe(0);
        });

        it('gives the tab stop to an item added later when there was none', async () => {
            const toolbar = create();
            const late = button('Late');

            toolbar.addContent(late);
            await Promise.resolve();

            expect(controls(toolbar)[0].tabIndex).toBe(0);
        });
    });

    describe('arrow keys', () => {
        const focused = (toolbar: Toolbar, index: number): HTMLElement => {
            const control = controls(toolbar)[index];
            control.focus();
            return control;
        };

        it('moves down and up in a vertical toolbar, and wraps around', () => {
            const toolbar = create(button('A'), button('B'), button('C'));
            const [a, b, c] = controls(toolbar);

            press(focused(toolbar, 0), 'ArrowDown');
            expect(document.activeElement).toBe(b);

            press(b, 'ArrowUp');
            expect(document.activeElement).toBe(a);

            press(a, 'ArrowUp');
            expect(document.activeElement).toBe(c);

            press(c, 'ArrowDown');
            expect(document.activeElement).toBe(a);
        });

        it('uses left and right in a horizontal toolbar', () => {
            const toolbar = create(button('A'), button('B'));
            toolbar.orientation = 'horizontal';
            const [a, b] = controls(toolbar);

            press(focused(toolbar, 0), 'ArrowRight');
            expect(document.activeElement).toBe(b);

            press(b, 'ArrowLeft');
            expect(document.activeElement).toBe(a);
        });

        it('ignores the keys of the other orientation', () => {
            const toolbar = create(button('A'), button('B'));
            const [a] = controls(toolbar);

            const event = press(focused(toolbar, 0), 'ArrowRight');

            expect(document.activeElement).toBe(a);
            expect(event.defaultPrevented).toBe(false);
        });

        it('goes to the first and last control with Home and End', () => {
            const toolbar = create(button('A'), button('B'), button('C'));
            const [a, , c] = controls(toolbar);

            press(focused(toolbar, 1), 'End');
            expect(document.activeElement).toBe(c);

            press(c, 'Home');
            expect(document.activeElement).toBe(a);
        });

        it('skips disabled items', () => {
            const toolbar = create(button('A'), button('B', true), button('C'));
            const [a, c] = controls(toolbar).filter((x) => !x.disabled);

            press(focused(toolbar, 0), 'ArrowDown');

            expect(document.activeElement).toBe(c);
            expect(a).not.toBe(c);
        });

        it('leaves the arrows to a text field', () => {
            const input = document.createElement('input');
            const toolbar = create(button('A'), input);
            toolbar.orientation = 'horizontal';
            input.focus();

            const event = press(input, 'ArrowLeft');

            expect(event.defaultPrevented).toBe(false);
            expect(document.activeElement).toBe(input);
        });

        it('does nothing when the key was already handled', () => {
            const toolbar = create(button('A'), button('B'));
            const [a] = controls(toolbar);
            a.addEventListener('keydown', (e) => e.preventDefault());

            press(focused(toolbar, 0), 'ArrowDown');

            expect(document.activeElement).toBe(a);
        });
    });

    describe('items that delegate focus from a shadow root', () => {
        it('takes the tab stop on the host, since the button inside cannot be reached', () => {
            const items = [shadowItem(), shadowItem(), shadowItem()];
            create(...items);

            expect(items.map((item) => item.tabIndex)).toEqual([0, -1, -1]);
        });

        it('skips a host that is disabled', () => {
            const [first, second] = [shadowItem(true), shadowItem()];
            create(first, second);

            expect(second.tabIndex).toBe(0);
        });

        it('keeps one tab stop when the active host gets disabled', async () => {
            const [first, second] = [shadowItem(), shadowItem()];
            create(first, second);
            first.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

            first.disabled = true;
            await Promise.resolve();

            expect(second.tabIndex).toBe(0);
        });

        it('moves the tab stop to the host that was focused last', () => {
            const items = [shadowItem(), shadowItem(), shadowItem()];
            create(...items);

            // The focus comes from inside the shadow root; its `target` is the host.
            items[1].dispatchEvent(
                new FocusEvent('focusin', { bubbles: true })
            );

            expect(items.map((item) => item.tabIndex)).toEqual([-1, 0, -1]);
        });

        it('moves between them with the arrow keys, focusing the host', () => {
            const items = [shadowItem(), shadowItem(), shadowItem()];
            const toolbar = create(...items);
            toolbar.orientation = 'horizontal';

            press(items[0], 'ArrowRight');
            expect(document.activeElement).toBe(items[1]);

            press(items[1], 'End');
            expect(document.activeElement).toBe(items[2]);

            press(items[2], 'ArrowRight');
            expect(document.activeElement).toBe(items[0]);
        });

        it('works along with buttons that are in the page', () => {
            const light = button('Light');
            const shadow = shadowItem();
            const toolbar = create(light, shadow);
            const [inner] = controls(toolbar);

            // The first control is the light button's; the host comes after it.
            expect(inner.tabIndex).toBe(0);
            expect(shadow.tabIndex).toBe(-1);

            press(inner, 'ArrowDown');
            expect(document.activeElement).toBe(shadow);
        });

        it('leaves the arrows to a text field inside the shadow root', () => {
            const item = shadowItem();
            const input = document.createElement('input');
            item.shadowRoot!.append(input);
            const toolbar = create(button('A'), item);
            toolbar.orientation = 'horizontal';

            // Inside a shadow root the event reaches the toolbar retargeted to
            // the host, so the toolbar looks at where it started.
            const event = new KeyboardEvent('keydown', {
                key: 'ArrowLeft',
                bubbles: true,
                composed: true,
                cancelable: true,
            });
            input.dispatchEvent(event);

            expect(event.defaultPrevented).toBe(false);
        });
    });
});
