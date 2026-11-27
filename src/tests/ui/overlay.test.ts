// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Overlay } from '@/ui/overlay/overlay';

const create = (attrs: Record<string, string> = {}): Overlay => {
    const element = new Overlay();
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

describe('Overlay', () => {
    it('renders the label, a close button and an empty content area', () => {
        const overlay = create({ label: 'Layers' });
        const { panel, label, close, content } = overlay.elems;

        expect(overlay.classList.contains('overlay-component')).toBe(true);
        expect(label.textContent).toBe('Layers');
        expect(panel.getAttribute('aria-label')).toBe('Layers');
        expect(close.tagName.toLowerCase()).toBe('button-component');
        expect(content.childNodes).toHaveLength(0);
    });

    it('shows the label as text, never as HTML', () => {
        const overlay = create({ label: '<img src=x onerror=alert(1)>' });

        expect(overlay.elems.label.querySelector('img')).toBeNull();
        expect(overlay.elems.label.textContent).toBe(
            '<img src=x onerror=alert(1)>'
        );
    });

    it('updates the label when the attribute changes', () => {
        const overlay = create({ label: 'Layers' });

        overlay.label = 'Legend';
        expect(overlay.elems.label.textContent).toBe('Legend');
        expect(overlay.elems.panel.getAttribute('aria-label')).toBe('Legend');

        overlay.removeAttribute('label');
        expect(overlay.elems.label.textContent).toBe('');
        expect(overlay.elems.panel.hasAttribute('aria-label')).toBe(false);
    });

    it('moves the host children into the content area', () => {
        const overlay = new Overlay();
        const child = document.createElement('p');
        overlay.append(child);
        document.body.append(overlay);

        expect(overlay.elems.content.contains(child)).toBe(true);
        expect(overlay.elems.panel.contains(child)).toBe(true);
    });

    describe('content', () => {
        it('replaces the content once rendered', () => {
            const overlay = create();
            const first = document.createElement('div');
            const second = document.createElement('div');

            overlay.content = first;
            overlay.content = second;

            expect([...overlay.elems.content.children]).toEqual([second]);
        });

        it('appends with addContent', () => {
            const overlay = create();
            const first = document.createElement('div');
            const second = document.createElement('div');

            overlay.content = first;
            overlay.addContent(second);

            expect([...overlay.elems.content.children]).toEqual([
                first,
                second,
            ]);
        });

        it('keeps the content set before the overlay is connected', () => {
            const overlay = new Overlay();
            const content = document.createElement('div');

            overlay.content = content;
            document.body.append(overlay);

            expect([...overlay.elems.content.children]).toEqual([content]);
        });
    });

    describe('open state', () => {
        it('follows the open attribute through the property', () => {
            const overlay = create();
            expect(overlay.open).toBe(false);

            overlay.open = true;
            expect(overlay.hasAttribute('open')).toBe(true);

            overlay.toggle();
            expect(overlay.open).toBe(false);
        });

        it('dispatches a bubbling openchange event on every change of state', () => {
            const overlay = create();
            const onChange = vi.fn();
            document.body.addEventListener('openchange', onChange);

            overlay.open = true;
            overlay.open = true;
            overlay.setAttribute('open', 'again');
            overlay.open = false;

            expect(onChange).toHaveBeenCalledTimes(2);
            expect(onChange.mock.calls[0][0].detail).toEqual({ open: true });
            expect(onChange.mock.calls[1][0].detail).toEqual({ open: false });
        });

        it('closes with the close button', () => {
            const overlay = create({ open: '' });

            overlay.elems.close.click();

            expect(overlay.open).toBe(false);
        });

        it('closes with Escape unless something inside already handled it', () => {
            const overlay = create({ open: '' });
            const input = document.createElement('input');
            overlay.elems.content.append(input);
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') event.preventDefault();
            });

            press(input, 'Escape');
            expect(overlay.open).toBe(true);

            press(overlay.elems.content, 'Enter');
            expect(overlay.open).toBe(true);

            press(overlay.elems.content, 'Escape');
            expect(overlay.open).toBe(false);
        });
    });

    describe('configured before connecting', () => {
        it('applies label, content and open once mounted', () => {
            const content = document.createElement('div');
            const overlay = new Overlay();
            overlay.label = 'Layers';
            overlay.content = content;
            overlay.open = true;

            document.body.append(overlay);

            expect(overlay.elems.label.textContent).toBe('Layers');
            expect(overlay.open).toBe(true);
            expect(overlay.elems.content.contains(content)).toBe(true);
        });
    });
});
