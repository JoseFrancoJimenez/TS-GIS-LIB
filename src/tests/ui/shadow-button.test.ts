// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShadowButton } from '@/ui/buttons/shadow/shadow-button';

const create = (attrs: Record<string, string> = {}): ShadowButton => {
    const button = new ShadowButton();
    for (const [name, value] of Object.entries(attrs)) {
        button.setAttribute(name, value);
    }
    return document.body.appendChild(button);
};

const control = (button: ShadowButton): HTMLButtonElement =>
    button.elems.control;

/** The `<i>` the button put in its `icon` slot. */
const iconOf = (button: ShadowButton): HTMLElement | null =>
    button.querySelector('i[slot="icon"]');

afterEach(() => {
    document.body.replaceChildren();
});

describe('ShadowButton', () => {
    it('renders a plain inner button in its shadow root from the initial attributes', () => {
        const button = create({ text: 'Save', disabled: '' });

        expect(button.shadowRoot!.querySelector('button')).toBe(
            control(button)
        );
        expect(control(button).type).toBe('button');
        expect(control(button).disabled).toBe(true);
        expect(button.elems.label.textContent).toBe('Save');
    });

    it('keeps the inner button out of the page: the host has no button inside', () => {
        const button = create({ text: 'Save' });

        expect(button.querySelector('button')).toBeNull();
    });

    it('adds the icon to the host with slot="icon", where the shadow root shows it', () => {
        const button = create({ icon: 'fa fa-save' });

        const icon = iconOf(button)!;
        expect(icon.className).toBe('fa fa-save');
        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(
            button
                .shadowRoot!.querySelector<HTMLSlotElement>(
                    'slot[name="icon"]'
                )!
                .assignedNodes()
        ).toEqual([icon]);
    });

    it('reacts to attribute changes after render', () => {
        const button = create({ text: 'Save', icon: 'fa fa-save' });
        const first = iconOf(button);

        button.text = 'Cancel';
        button.icon = 'fa fa-x';
        button.disabled = true;

        expect(button.elems.label.textContent).toBe('Cancel');
        expect(control(button).disabled).toBe(true);
        expect(iconOf(button)!.className).toBe('fa fa-x');
        expect(first!.isConnected).toBe(false);
        expect(button.querySelectorAll('i')).toHaveLength(1);
    });

    it('removes the icon when the attribute is cleared', () => {
        const button = create({ icon: 'fa fa-save' });

        button.icon = '';

        expect(button.querySelector('i')).toBeNull();
    });

    it('does not touch an icon the page put in the slot itself', () => {
        const mine = document.createElement('i');
        mine.slot = 'icon';
        const button = new ShadowButton();
        button.append(mine);
        document.body.append(button);

        expect(mine.parentElement).toBe(button);
        expect(
            button
                .shadowRoot!.querySelector<HTMLSlotElement>(
                    'slot[name="icon"]'
                )!
                .assignedNodes()
        ).toEqual([mine]);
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

    it('reads icon-position from the attribute, defaulting to start', () => {
        const button = create({ text: 'Next' });
        expect(button.iconPosition).toBe('start');

        button.iconPosition = 'end';

        expect(button.getAttribute('icon-position')).toBe('end');
        expect(button.iconPosition).toBe('end');
    });

    it('delegates focus to its inner button', () => {
        // jsdom does not implement `delegatesFocus`, so look at the call.
        const attach = vi.spyOn(HTMLElement.prototype, 'attachShadow');

        new ShadowButton();

        expect(attach).toHaveBeenCalledWith({
            mode: 'open',
            delegatesFocus: true,
        });
        attach.mockRestore();
    });

    it('adds its root class to the host', () => {
        expect(create().classList.contains('shadow-button-component')).toBe(
            true
        );
    });
});
