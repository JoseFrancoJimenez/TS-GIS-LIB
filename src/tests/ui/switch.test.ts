// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Switch } from '@/ui/switch/switch';

const create = (attrs: Record<string, string> = {}): Switch => {
    const element = new Switch();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    return document.body.appendChild(element);
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('Switch', () => {
    it('renders a native switch from the initial attributes', () => {
        const element = create({ text: 'RACE', checked: '', disabled: '' });
        const { control, label } = element.elems;

        expect(control.type).toBe('checkbox');
        expect(control.getAttribute('role')).toBe('switch');
        expect(control.checked).toBe(true);
        expect(control.disabled).toBe(true);
        expect(label.textContent).toBe('RACE');
        expect(control.hasAttribute('aria-label')).toBe(false);
    });

    it('keeps the checked attribute in sync with user changes and emits change', () => {
        const element = create({ text: 'RACE' });
        const onChange = vi.fn();
        document.body.addEventListener('change', onChange);

        element.elems.control.click();
        expect(element.checked).toBe(true);
        expect(onChange).toHaveBeenCalledTimes(1);

        element.elems.control.click();
        expect(element.checked).toBe(false);
    });

    it('applies programmatic changes to the input without emitting change', () => {
        const element = create({ text: 'RACE' });
        const onChange = vi.fn();
        element.addEventListener('change', onChange);

        element.checked = true;
        element.disabled = true;

        expect(element.elems.control.checked).toBe(true);
        expect(element.elems.control.disabled).toBe(true);
        expect(onChange).not.toHaveBeenCalled();
    });

    it('is not made inert when it is disabled: its input is, and still announced', () => {
        const element = create({ text: 'RACE' });

        element.disabled = true;

        expect(element.elems.control.disabled).toBe(true);
        expect(element.hasAttribute('inert')).toBe(false);
    });

    it('falls back to aria-label, title, then a default name without text', () => {
        const element = create({ title: 'Layer' });
        const { control } = element.elems;
        expect(control.getAttribute('aria-label')).toBe('Layer');

        element.setAttribute('aria-label', 'Show layer');
        expect(control.getAttribute('aria-label')).toBe('Show layer');

        element.removeAttribute('aria-label');
        element.removeAttribute('title');
        expect(control.getAttribute('aria-label')).toBe('Switch');
    });

    it('reads and writes label-position, defaulting to end', () => {
        const element = create({ text: 'RACE' });
        expect(element.labelPosition).toBe('end');

        element.labelPosition = 'start';
        expect(element.getAttribute('label-position')).toBe('start');
        expect(element.labelPosition).toBe('start');

        element.setAttribute('label-position', 'nonsense');
        expect(element.labelPosition).toBe('end');
    });
});
