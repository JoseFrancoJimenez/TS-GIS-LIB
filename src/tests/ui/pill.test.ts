// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Button } from '@/ui/buttons';
import { Pill } from '@/ui/pill/pill';
import type { PillExpandedChangeDetail } from '@/ui/pill';

const create = (
    attrs: Record<string, string> = {},
    ...children: Node[]
): Pill => {
    const element = new Pill();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    element.append(...children);
    return document.body.appendChild(element);
};

/**
 * The real `<button>` inside one of the pill's `Button`s: what the browser
 * and assistive technology see, and where a user clicks and has the focus.
 */
const real = (button: Button): HTMLButtonElement => button.elems.control;

/** Listens to `expandedchange` and returns what it hears. */
const listen = (pill: Pill): ReturnType<typeof vi.fn> => {
    const heard = vi.fn();
    pill.addEventListener('expandedchange', (event) =>
        heard((event as CustomEvent<PillExpandedChangeDetail>).detail)
    );
    return heard;
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('Pill', () => {
    describe('render', () => {
        it('renders the content and the two buttons, and starts collapsed', () => {
            const pill = create({ text: 'Notice' });
            const { content, body, collapse, pill: toggle } = pill.elems;

            expect(pill.classList.contains('pill-component')).toBe(true);
            expect(pill.expanded).toBe(false);
            expect(body.parentElement).toBe(content);
            expect(collapse.localName).toBe('button-component');
            expect(toggle.localName).toBe('button-component');
            expect(real(collapse).type).toBe('button');
            expect(real(toggle).type).toBe('button');
        });

        it('draws the collapse button as a Font Awesome icon', () => {
            const pill = create({ text: 'Notice' });
            const { collapse } = pill.elems;

            expect(collapse.icon).toBe('fa-solid fa-xmark');
            expect(collapse.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-xmark'
            );
            expect(collapse.text).toBe('');
        });

        it('moves the host children into the content, and addContent() adds more', () => {
            const note = document.createElement('p');
            const pill = create({}, note);
            const more = document.createElement('p');

            pill.addContent(more);

            expect(pill.elems.body.children).toHaveLength(2);
            expect(pill.elems.body.contains(note)).toBe(true);
            expect(pill.elems.body.contains(more)).toBe(true);
        });

        it('shows the text as text, never as HTML', () => {
            const pill = create({ text: '<img src=x onerror=alert(1)>' });
            const { label } = pill.elems.pill.elems;

            expect(label.querySelector('img')).toBeNull();
            expect(label.textContent).toBe('<img src=x onerror=alert(1)>');
        });

        it('updates the text when the attribute changes', () => {
            const pill = create({ text: 'One' });

            pill.text = 'Two';
            expect(pill.elems.pill.elems.label.textContent).toBe('Two');

            pill.removeAttribute('text');
            expect(pill.elems.pill.elems.label.textContent).toBe('');
        });

        it('shows the state it was given before it was connected', () => {
            const pill = new Pill();
            pill.text = 'Early';
            pill.expanded = true;
            document.body.append(pill);

            expect(pill.elems.pill.elems.label.textContent).toBe('Early');
            expect(real(pill.elems.pill).getAttribute('aria-expanded')).toBe(
                'true'
            );
        });
    });

    describe('accessibility', () => {
        it('points both buttons to the content, with an id of its own', () => {
            const first = create({ text: 'A' });
            const second = create({ text: 'B' });

            const id = first.elems.content.id;
            expect(id).not.toBe('');
            expect(
                real(first.elems.collapse).getAttribute('aria-controls')
            ).toBe(id);
            expect(real(first.elems.pill).getAttribute('aria-controls')).toBe(
                id
            );
            expect(second.elems.content.id).not.toBe(id);
        });

        it('says whether it is expanded on both real buttons, and follows the state', () => {
            const pill = create({ text: 'Notice' });
            const collapse = real(pill.elems.collapse);
            const toggle = real(pill.elems.pill);

            expect(collapse.getAttribute('aria-expanded')).toBe('false');
            expect(toggle.getAttribute('aria-expanded')).toBe('false');

            pill.expanded = true;
            expect(collapse.getAttribute('aria-expanded')).toBe('true');
            expect(toggle.getAttribute('aria-expanded')).toBe('true');

            pill.expanded = false;
            expect(toggle.getAttribute('aria-expanded')).toBe('false');
        });

        it('names the pill with its text unless an expand label says otherwise', () => {
            const pill = create({ text: 'Notice' });
            const toggle = real(pill.elems.pill);
            expect(toggle.hasAttribute('aria-label')).toBe(false);

            pill.expandLabel = 'Show the notice';
            expect(toggle.getAttribute('aria-label')).toBe('Show the notice');

            pill.removeAttribute('expand-label');
            expect(toggle.hasAttribute('aria-label')).toBe(false);
        });

        it('names a pill that has no text and no expand label with a default', () => {
            const pill = create();
            const toggle = real(pill.elems.pill);

            expect(toggle.getAttribute('aria-label')).toBe('Expand');

            pill.text = 'Notice';
            expect(toggle.hasAttribute('aria-label')).toBe(false);
        });

        it('names the collapse button with its label, or a default', () => {
            const pill = create({ 'collapse-label': 'Hide the notice' });
            const collapse = real(pill.elems.collapse);
            expect(collapse.getAttribute('aria-label')).toBe('Hide the notice');

            pill.removeAttribute('collapse-label');
            expect(collapse.getAttribute('aria-label')).toBe('Collapse');

            pill.collapseLabel = 'Close';
            expect(collapse.getAttribute('aria-label')).toBe('Close');
        });
    });

    describe('state', () => {
        it('expands with the pill and collapses with the collapse button', () => {
            const pill = create({ text: 'Notice' });

            real(pill.elems.pill).click();
            expect(pill.expanded).toBe(true);

            real(pill.elems.collapse).click();
            expect(pill.expanded).toBe(false);
        });

        it('dispatches expandedchange when the state changes, whoever changes it', () => {
            const pill = create({ text: 'Notice' });
            const heard = listen(pill);

            pill.expanded = true;
            real(pill.elems.collapse).click();
            real(pill.elems.pill).click();
            pill.removeAttribute('expanded');

            expect(heard.mock.calls).toEqual([
                [{ expanded: true }],
                [{ expanded: false }],
                [{ expanded: true }],
                [{ expanded: false }],
            ]);
        });

        it('does not dispatch when nothing changes', () => {
            const pill = create({ expanded: '' });
            const heard = listen(pill);

            pill.expanded = true;
            pill.setAttribute('expanded', 'yes');
            pill.expanded = false;
            pill.expanded = false;

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ expanded: false });
        });

        it('lets the event bubble, so a page can listen on a container', () => {
            const pill = create({ text: 'Notice' });
            const onChange = vi.fn();
            document.body.addEventListener('expandedchange', onChange);

            pill.expanded = true;

            document.body.removeEventListener('expandedchange', onChange);
            expect(onChange).toHaveBeenCalledTimes(1);
        });
    });

    describe('focus', () => {
        it('gives the focus to the collapse button when the pill expands', () => {
            const pill = create({ text: 'Notice' });
            real(pill.elems.pill).focus();

            real(pill.elems.pill).click();

            expect(document.activeElement).toBe(real(pill.elems.collapse));
        });

        it('gives the focus to the pill when the collapse button collapses', () => {
            const pill = create({ text: 'Notice', expanded: '' });
            real(pill.elems.collapse).focus();

            real(pill.elems.collapse).click();

            expect(document.activeElement).toBe(real(pill.elems.pill));
        });

        it('gives the focus to the pill when the page collapses it with the focus in the content', () => {
            const inside = document.createElement('button');
            const pill = create({ text: 'Notice', expanded: '' }, inside);
            inside.focus();

            pill.expanded = false;

            expect(document.activeElement).toBe(real(pill.elems.pill));
        });

        it('does not touch the focus when it is somewhere else', () => {
            const outside = document.createElement('button');
            document.body.append(outside);
            const pill = create({ text: 'Notice', expanded: '' });
            outside.focus();

            pill.expanded = false;
            expect(document.activeElement).toBe(outside);

            pill.expanded = true;
            expect(document.activeElement).toBe(outside);
        });
    });
});
