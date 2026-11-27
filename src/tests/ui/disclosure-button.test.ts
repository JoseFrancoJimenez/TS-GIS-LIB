// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DisclosureButton } from '@/ui/buttons/disclosure/disclosure-button';

const create = (attrs: Record<string, string> = {}): DisclosureButton => {
    const button = new DisclosureButton();
    for (const [name, value] of Object.entries(attrs)) {
        button.setAttribute(name, value);
    }
    return document.body.appendChild(button);
};

const addPanel = (id: string, hidden = false): HTMLElement => {
    const panel = document.createElement('div');
    panel.id = id;
    panel.hidden = hidden;
    return document.body.appendChild(panel);
};

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

describe('DisclosureButton', () => {
    it('defaults aria-expanded to false and forwards it to the inner button', () => {
        const panel = addPanel('panel');
        const button = create({ text: 'Menu', 'aria-controls': 'panel' });

        expect(button.getAttribute('aria-expanded')).toBe('false');
        expect(button.expanded).toBe(false);
        expect(button.elems.control.getAttribute('aria-expanded')).toBe(
            'false'
        );
        expect(button.elems.control.getAttribute('aria-controls')).toBe(
            'panel'
        );
        expect(panel.hidden).toBe(true);
    });

    it('keeps the inner button in sync with aria-expanded and aria-controls', () => {
        const button = create({
            text: 'Menu',
            'aria-expanded': 'false',
            'aria-controls': 'panel',
        });
        const { control } = button.elems;

        button.setAttribute('aria-expanded', 'true');
        expect(control.getAttribute('aria-expanded')).toBe('true');

        button.setAttribute('aria-controls', 'other');
        expect(control.getAttribute('aria-controls')).toBe('other');

        button.removeAttribute('aria-expanded');
        expect(control.hasAttribute('aria-expanded')).toBe(false);
    });

    it('shows the initially expanded target', () => {
        const panel = addPanel('panel', true);
        create({
            text: 'Menu',
            'aria-expanded': 'true',
            'aria-controls': 'panel',
        });

        expect(panel.hidden).toBe(false);
    });

    it('flips the state, the target and emits a bubbling change on click', () => {
        const panel = addPanel('panel');
        const button = create({ text: 'Menu', 'aria-controls': 'panel' });
        const onChange = vi.fn();
        document.body.addEventListener('change', onChange);

        button.elems.control.click();
        expect(button.expanded).toBe(true);
        expect(button.elems.control.getAttribute('aria-expanded')).toBe('true');
        expect(panel.hidden).toBe(false);
        expect(onChange).toHaveBeenCalledTimes(1);

        button.elems.control.click();
        expect(button.expanded).toBe(false);
        expect(panel.hidden).toBe(true);
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it('controls several targets listed in aria-controls', () => {
        const first = addPanel('first');
        const second = addPanel('second');
        const button = create({ text: 'Menu', 'aria-controls': 'first second' });

        button.expanded = true;

        expect(first.hidden).toBe(false);
        expect(second.hidden).toBe(false);
    });

    it('does nothing on click when disabled', () => {
        const button = create({
            text: 'Menu',
            disabled: '',
            'aria-controls': 'panel',
        });

        button.click();

        expect(button.expanded).toBe(false);
    });

    it('warns when aria-controls is missing', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        create({ text: 'Menu' });

        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('aria-controls');
    });

    it('warns on click when the target id does not exist', () => {
        const button = create({ text: 'Menu', 'aria-controls': 'missing' });
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        button.elems.control.click();

        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('missing');
    });

    it('does not warn when the target exists', () => {
        addPanel('panel');
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const button = create({ text: 'Menu', 'aria-controls': 'panel' });

        button.elems.control.click();

        expect(warn).not.toHaveBeenCalled();
    });
});
