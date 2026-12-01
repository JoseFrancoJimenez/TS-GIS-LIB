// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from '@/ui/buttons/base/button';

const create = (attrs: Record<string, string> = {}): Button => {
    const button = new Button();
    for (const [name, value] of Object.entries(attrs)) {
        button.setAttribute(name, value);
    }
    return document.body.appendChild(button);
};

const control = (button: Button): HTMLButtonElement => button.elems.control;

afterEach(() => {
    document.body.replaceChildren();
});

describe('Button', () => {
    it('renders a plain inner button from the initial attributes', () => {
        const button = create({
            text: 'Save',
            icon: 'fa fa-save',
            disabled: '',
        });

        expect(control(button).type).toBe('button');
        expect(control(button).disabled).toBe(true);
        expect(button.elems.label.textContent).toBe('Save');
        expect(button.elems.icon.querySelector('i')?.className).toBe(
            'fa fa-save'
        );
    });

    it('reacts to attribute changes after render', () => {
        const button = create({ text: 'Save' });

        button.text = 'Cancel';
        button.icon = 'fa fa-x';
        button.disabled = true;

        expect(button.elems.label.textContent).toBe('Cancel');
        expect(button.elems.icon.querySelector('i')?.className).toBe('fa fa-x');
        expect(control(button).disabled).toBe(true);
    });

    it('is not made inert when it is disabled: its button is, and still announced', () => {
        const button = create({ text: 'Save' });

        button.disabled = true;

        expect(control(button).disabled).toBe(true);
        expect(button.hasAttribute('inert')).toBe(false);
    });

    it('needs no aria-label when it has visible text', () => {
        expect(
            control(create({ text: 'Save' })).hasAttribute('aria-label')
        ).toBe(false);
    });

    it('names an icon-only button from aria-label, then title, then a default', () => {
        const labelled = create({ icon: 'x', 'aria-label': 'Close panel' });
        const titled = create({ icon: 'x', title: 'Close' });
        const bare = create({ icon: 'x' });

        expect(control(labelled).getAttribute('aria-label')).toBe(
            'Close panel'
        );
        expect(control(titled).getAttribute('aria-label')).toBe('Close');
        expect(control(bare).getAttribute('aria-label')).toBe('Button');

        bare.title = 'Filter';
        expect(control(bare).getAttribute('aria-label')).toBe('Filter');
    });

    it('forwards aria-expanded and aria-controls from the host to the inner button', () => {
        const button = create({
            text: 'Filter',
            'aria-expanded': 'false',
            'aria-controls': 'panel',
        });

        expect(control(button).getAttribute('aria-expanded')).toBe('false');
        expect(control(button).getAttribute('aria-controls')).toBe('panel');
    });

    it('follows changes to them, and removes them when the host loses them', () => {
        const button = create({ text: 'Filter' });
        expect(control(button).hasAttribute('aria-expanded')).toBe(false);

        button.setAttribute('aria-expanded', 'true');
        button.setAttribute('aria-controls', 'panel');
        expect(control(button).getAttribute('aria-expanded')).toBe('true');
        expect(control(button).getAttribute('aria-controls')).toBe('panel');

        button.setAttribute('aria-expanded', 'false');
        expect(control(button).getAttribute('aria-expanded')).toBe('false');

        button.removeAttribute('aria-expanded');
        button.removeAttribute('aria-controls');
        expect(control(button).hasAttribute('aria-expanded')).toBe(false);
        expect(control(button).hasAttribute('aria-controls')).toBe(false);
    });

    it('forwards no other ARIA attribute', () => {
        const button = create({ text: 'Filter', 'aria-haspopup': 'menu' });

        expect(control(button).hasAttribute('aria-haspopup')).toBe(false);
    });
});
