// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToggleButton } from '@/ui/buttons/toggle/toggle-button';

const create = (attrs: Record<string, string> = {}): ToggleButton => {
    const button = new ToggleButton();
    for (const [name, value] of Object.entries(attrs)) {
        button.setAttribute(name, value);
    }
    return document.body.appendChild(button);
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('ToggleButton', () => {
    it('mirrors pressed to aria-pressed, initially and on change', () => {
        const button = create({ text: 'Measure', pressed: '' });
        const { control } = button.elems;

        expect(control.getAttribute('aria-pressed')).toBe('true');

        button.pressed = false;
        expect(control.getAttribute('aria-pressed')).toBe('false');
    });

    it('flips pressed and emits a bubbling change on click', () => {
        const button = create({ text: 'Measure' });
        const onChange = vi.fn();
        document.body.addEventListener('change', onChange);

        button.elems.control.click();
        expect(button.pressed).toBe(true);
        expect(onChange).toHaveBeenCalledTimes(1);

        button.elems.control.click();
        expect(button.pressed).toBe(false);
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it('ignores clicks while disabled', () => {
        const button = create({ text: 'Measure', disabled: '' });
        const onChange = vi.fn();
        button.addEventListener('change', onChange);

        button.click();

        expect(button.pressed).toBe(false);
        expect(onChange).not.toHaveBeenCalled();
    });

    it('does not copy pressed onto the inner button', () => {
        const button = create({ text: 'Measure', pressed: '' });

        expect(button.elems.control.hasAttribute('pressed')).toBe(false);
    });
});
