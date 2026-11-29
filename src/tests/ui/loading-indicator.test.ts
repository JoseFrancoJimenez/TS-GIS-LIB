// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { LoadingIndicator } from '@/ui/loadingIndicator/loading-indicator';

const create = (attrs: Record<string, string> = {}): LoadingIndicator => {
    const element = new LoadingIndicator();
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    return document.body.appendChild(element);
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('LoadingIndicator', () => {
    describe('render', () => {
        it('renders a card with the label and a status region, and starts not loading', () => {
            const indicator = create();
            const { card, label, status } = indicator.elems;

            expect(
                indicator.classList.contains('loading-indicator-component')
            ).toBe(true);
            expect(indicator.loading).toBe(false);
            expect(card.contains(label)).toBe(true);
            expect(card.querySelector('.loading-indicator__spinner')).not.toBe(
                null
            );
            expect(status.getAttribute('role')).toBe('status');
            expect(card.contains(status)).toBe(false);
        });

        it('says "Loading" unless it has a label', () => {
            const plain = create();
            const named = create({ label: 'Loading layers' });

            expect(plain.label).toBe('Loading');
            expect(plain.elems.label.textContent).toBe('Loading');
            expect(named.label).toBe('Loading layers');
            expect(named.elems.label.textContent).toBe('Loading layers');
        });

        it('shows the label as text, never as HTML', () => {
            const indicator = create({ label: '<img src=x onerror=alert(1)>' });

            expect(indicator.elems.label.querySelector('img')).toBeNull();
            expect(indicator.elems.label.textContent).toBe(
                '<img src=x onerror=alert(1)>'
            );
        });

        it('updates the label when the attribute changes, and falls back when it is removed', () => {
            const indicator = create({ label: 'One' });

            indicator.label = 'Two';
            expect(indicator.elems.label.textContent).toBe('Two');

            indicator.removeAttribute('label');
            expect(indicator.elems.label.textContent).toBe('Loading');
        });

        it('shows the state it was given before it was connected', () => {
            const indicator = new LoadingIndicator();
            indicator.label = 'Early';
            indicator.loading = true;
            document.body.append(indicator);

            expect(indicator.elems.label.textContent).toBe('Early');
            expect(indicator.elems.status.textContent).toBe('Early');
        });
    });

    describe('state', () => {
        it('is the loading attribute, which the property sets and reads', () => {
            const indicator = create();

            indicator.loading = true;
            expect(indicator.hasAttribute('loading')).toBe(true);
            expect(indicator.loading).toBe(true);

            indicator.loading = false;
            expect(indicator.hasAttribute('loading')).toBe(false);
            expect(indicator.loading).toBe(false);
        });
    });

    describe('icon', () => {
        it('is a round spinner of its own unless the page gives it an icon', () => {
            const { icon } = create().elems;

            expect(icon.querySelector('.loading-indicator__spinner')).not.toBe(
                null
            );
            expect(icon.querySelector('i')).toBeNull();
            expect(icon.children).toHaveLength(1);
        });

        it('is an <i> with the classes it is given', () => {
            const indicator = create({ icon: 'fa-solid fa-gear fa-spin' });
            const { icon } = indicator.elems;

            expect(indicator.icon).toBe('fa-solid fa-gear fa-spin');
            expect(icon.querySelector('i')?.className).toBe(
                'fa-solid fa-gear fa-spin'
            );
            expect(
                icon.querySelector('.loading-indicator__spinner')
            ).toBeNull();
            expect(icon.children).toHaveLength(1);
        });

        it('changes with the attribute, and goes back to the spinner when it is removed', () => {
            const indicator = create({ icon: 'fa-solid fa-gear' });

            indicator.icon = 'fa-solid fa-circle-notch';
            expect(indicator.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-circle-notch'
            );
            expect(indicator.elems.icon.children).toHaveLength(1);

            indicator.removeAttribute('icon');
            expect(indicator.elems.icon.querySelector('i')).toBeNull();
            expect(
                indicator.elems.icon.querySelector(
                    '.loading-indicator__spinner'
                )
            ).not.toBe(null);
        });

        it('shows the icon it was given before it was connected', () => {
            const indicator = new LoadingIndicator();
            indicator.icon = 'fa-solid fa-gear';
            document.body.append(indicator);

            expect(indicator.elems.icon.querySelector('i')?.className).toBe(
                'fa-solid fa-gear'
            );
        });
    });

    describe('icon position', () => {
        it('is the bottom, below the label, unless the attribute is one of the four', () => {
            const indicator = create();
            expect(indicator.iconPosition).toBe('bottom');

            for (const position of ['top', 'start', 'end', 'bottom'] as const) {
                indicator.iconPosition = position;
                expect(indicator.getAttribute('icon-position')).toBe(position);
                expect(indicator.iconPosition).toBe(position);
            }

            indicator.setAttribute('icon-position', 'left');
            expect(indicator.iconPosition).toBe('bottom');

            indicator.removeAttribute('icon-position');
            expect(indicator.iconPosition).toBe('bottom');
        });
    });

    describe('accessibility', () => {
        it('shows no text, and still announces the default label, when the label is empty', () => {
            const indicator = create({ label: '', loading: '' });

            expect(indicator.label).toBe('');
            expect(indicator.elems.label.textContent).toBe('');
            expect(indicator.elems.status.textContent).toBe('Loading');
        });

        it('hides the card from assistive technology: the status says it instead', () => {
            const indicator = create({ loading: '' });

            expect(indicator.elems.card.getAttribute('aria-hidden')).toBe(
                'true'
            );
        });

        it('puts the label in the status while it loads, and empties it when it stops', () => {
            const indicator = create({ label: 'Loading layers' });
            expect(indicator.elems.status.textContent).toBe('');

            indicator.loading = true;
            expect(indicator.elems.status.textContent).toBe('Loading layers');

            indicator.loading = false;
            expect(indicator.elems.status.textContent).toBe('');
        });

        it('keeps the status right when the label changes', () => {
            const indicator = create({ label: 'One', loading: '' });

            indicator.label = 'Two';
            expect(indicator.elems.status.textContent).toBe('Two');

            indicator.loading = false;
            indicator.label = 'Three';
            expect(indicator.elems.status.textContent).toBe('');
        });

        it('does not announce again when only the attribute value changes', () => {
            const indicator = create({ loading: '' });
            const { status } = indicator.elems;
            status.textContent = 'marker';

            indicator.setAttribute('loading', 'yes');

            expect(status.textContent).toBe('marker');
        });
    });
});
