// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Panel } from '@/ui/panel/panel';

const create = (attrs: Record<string, string> = {}): Panel => {
    const element = new Panel();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    return document.body.appendChild(element);
};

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

describe('Panel', () => {
    it('renders the label, a close button and an empty content area', () => {
        const panel = create({ label: 'Layers' });
        const { body, label, close, content } = panel.elems;

        expect(panel.classList.contains('panel-component')).toBe(true);
        expect(label.textContent).toBe('Layers');
        expect(body.getAttribute('aria-label')).toBe('Layers');
        expect(close.tagName.toLowerCase()).toBe('button-component');
        expect(content.childNodes).toHaveLength(0);
    });

    it('shows the label as text, never as HTML', () => {
        const panel = create({ label: '<img src=x onerror=alert(1)>' });

        expect(panel.elems.label.querySelector('img')).toBeNull();
        expect(panel.elems.label.textContent).toBe(
            '<img src=x onerror=alert(1)>'
        );
    });

    it('updates the label when the attribute changes', () => {
        const panel = create({ label: 'Layers' });

        panel.label = 'Legend';
        expect(panel.elems.label.textContent).toBe('Legend');
        expect(panel.elems.body.getAttribute('aria-label')).toBe('Legend');

        panel.removeAttribute('label');
        expect(panel.elems.label.textContent).toBe('');
        expect(panel.elems.body.hasAttribute('aria-label')).toBe(false);
    });

    it('moves the host children into the content area', () => {
        const panel = new Panel();
        const child = document.createElement('p');
        panel.append(child);
        document.body.append(panel);

        expect(panel.elems.content.contains(child)).toBe(true);
        expect(panel.elems.body.contains(child)).toBe(true);
    });

    describe('header actions', () => {
        it('puts a child with slot="actions" in the header, before the close button', () => {
            const panel = new Panel();
            const action = document.createElement('button');
            action.slot = 'actions';
            panel.append(action);
            document.body.append(panel);

            const { actions, close, content } = panel.elems;
            expect(actions.contains(action)).toBe(true);
            expect(content.contains(action)).toBe(false);
            expect(
                actions.compareDocumentPosition(close) &
                    Node.DOCUMENT_POSITION_FOLLOWING
            ).toBeTruthy();
        });

        it('appends to the header with addContent(node, "actions")', () => {
            const panel = create();
            const action = document.createElement('button');

            panel.addContent(action, 'actions');

            expect(panel.elems.actions.contains(action)).toBe(true);
        });
    });

    describe('content', () => {
        it('replaces the content once rendered', () => {
            const panel = create();
            const first = document.createElement('div');
            const second = document.createElement('div');

            panel.content = first;
            panel.content = second;

            expect([...panel.elems.content.children]).toEqual([second]);
        });

        it('appends with addContent', () => {
            const panel = create();
            const first = document.createElement('div');
            const second = document.createElement('div');

            panel.content = first;
            panel.addContent(second);

            expect([...panel.elems.content.children]).toEqual([first, second]);
        });

        it('keeps the content set before the panel is connected', () => {
            const panel = new Panel();
            const content = document.createElement('div');

            panel.content = content;
            document.body.append(panel);

            expect([...panel.elems.content.children]).toEqual([content]);
        });
    });

    describe('closable', () => {
        it('is closable unless the attribute says "false"', () => {
            const panel = create();
            expect(panel.closable).toBe(true);

            panel.closable = false;
            expect(panel.getAttribute('closable')).toBe('false');
            expect(panel.closable).toBe(false);

            panel.closable = true;
            expect(panel.closable).toBe(true);
        });

        it('ignores Escape when it is not closable, but open still works', () => {
            const panel = create({ open: '', closable: 'false' });

            const event = press(panel, 'Escape');

            expect(panel.open).toBe(true);
            expect(event.defaultPrevented).toBe(false);

            panel.open = false;
            expect(panel.open).toBe(false);
        });
    });

    describe('open state', () => {
        it('follows the open attribute through the property', () => {
            const panel = create();
            expect(panel.open).toBe(false);

            panel.open = true;
            expect(panel.hasAttribute('open')).toBe(true);

            panel.toggle();
            expect(panel.open).toBe(false);
        });

        it('dispatches a bubbling openchange event on every change of state', () => {
            const panel = create();
            const onChange = vi.fn();
            document.body.addEventListener('openchange', onChange);

            panel.open = true;
            panel.open = true;
            panel.setAttribute('open', 'again');
            panel.open = false;

            expect(onChange).toHaveBeenCalledTimes(2);
            expect(onChange.mock.calls[0][0].detail).toEqual({ open: true });
            expect(onChange.mock.calls[1][0].detail).toEqual({ open: false });
        });

        it('closes with the close button', () => {
            const panel = create({ open: '' });

            panel.elems.close.click();

            expect(panel.open).toBe(false);
        });

        it('closes with Escape unless something inside already handled it', () => {
            const panel = create({ open: '' });
            const input = document.createElement('input');
            panel.elems.content.append(input);
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') event.preventDefault();
            });

            press(input, 'Escape');
            expect(panel.open).toBe(true);

            press(panel.elems.content, 'Enter');
            expect(panel.open).toBe(true);

            press(panel.elems.content, 'Escape');
            expect(panel.open).toBe(false);
        });
    });

    describe('configured before connecting', () => {
        it('applies label, content and open once mounted', () => {
            const content = document.createElement('div');
            const panel = new Panel();
            panel.label = 'Layers';
            panel.content = content;
            panel.open = true;

            document.body.append(panel);

            expect(panel.elems.label.textContent).toBe('Layers');
            expect(panel.open).toBe(true);
            expect(panel.elems.content.contains(content)).toBe(true);
        });
    });
});
