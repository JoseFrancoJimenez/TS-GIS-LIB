// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShadowWebComponent, WebComponent } from '@/components';
import type { RootClasses } from '@/components';

const CSS = '.box { color: red; }';

/** Has a default slot and a named one. */
class CardComponent extends ShadowWebComponent<{ box: HTMLElement }> {
    static readonly rootClass: RootClasses = 'card';
    static readonly styles = CSS;

    boxClassInAfterRender = '';

    /** What a subclass sees as its root. */
    get exposedRoot(): HTMLElement | ShadowRoot {
        return this.root;
    }

    override afterRender(): void {
        this.boxClassInAfterRender = this.elems.box.className;
    }

    override html(): string {
        return `
            <div class="box" data-elem="box"><slot></slot></div>
            <footer><slot name="footer"></slot></footer>
        `;
    }
}

/** Passes `delegatesFocus` to `attachShadow()`. */
class DelegatingComponent extends ShadowWebComponent {
    static readonly shadowOptions = {
        mode: 'open',
        delegatesFocus: true,
    } as const;

    override html(): string {
        return '<button>inside</button>';
    }
}

/** A component that is not in a shadow root, to compare. */
class LightComponent extends WebComponent {
    get exposedRoot(): HTMLElement | ShadowRoot {
        return this.root;
    }

    override html(): string {
        return '<div></div>';
    }
}

/** Counts how many times it is connected. */
class CountingElement extends HTMLElement {
    connections = 0;

    connectedCallback(): void {
        this.connections++;
    }
}

customElements.define('swc-counting', CountingElement);
customElements.define('swc-card', CardComponent);
customElements.define('swc-delegating', DelegatingComponent);
customElements.define('swc-light', LightComponent);

const el = (id: string, slot?: string): HTMLElement => {
    const element = document.createElement('p');
    element.id = id;
    if (slot !== undefined) element.slot = slot;
    return element;
};

const mount = (...children: Node[]): CardComponent => {
    const element = new CardComponent();
    element.append(...children);
    return document.body.appendChild(element);
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('ShadowWebComponent', () => {
    it('is a WebComponent', () => {
        expect(mount()).toBeInstanceOf(WebComponent);
    });

    it('renders into an open shadow root and leaves the host without template children', () => {
        const element = mount();

        expect(element.shadowRoot).not.toBeNull();
        expect(element.shadowRoot!.mode).toBe('open');
        expect(element.elems.box.getRootNode()).toBe(element.shadowRoot);
        expect(element.children).toHaveLength(0);
    });

    it('exposes the shadow root as `root`, where a WebComponent exposes the host', () => {
        const shadowed = mount();
        const light = document.body.appendChild(new LightComponent());

        expect(shadowed.exposedRoot).toBe(shadowed.shadowRoot);
        expect(light.exposedRoot).toBe(light);
        expect(light.shadowRoot).toBeNull();
    });

    it('keeps the host children in the light DOM, where the slots show them', () => {
        const kept = el('kept');
        const footer = el('foot', 'footer');

        const element = mount(kept, footer);

        expect([...element.children]).toEqual([kept, footer]);
        expect(element.elems.box.contains(kept)).toBe(false);
        expect(
            element.shadowRoot!.querySelector('slot')!.assignedNodes()
        ).toEqual([kept]);
        expect(
            element
                .shadowRoot!.querySelector<HTMLSlotElement>(
                    'slot[name="footer"]'
                )!
                .assignedNodes()
        ).toEqual([footer]);
    });

    it('does not take the host children out, so the components among them are not reconnected', () => {
        const child = new CountingElement();

        mount(child);

        expect(child.connections).toBe(1);
    });

    it('adds the root class to the host, and has elems when afterRender() runs', () => {
        const element = mount();

        expect(element.classList.contains('card')).toBe(true);
        expect(element.boxClassInAfterRender).toBe('box');
    });

    it('attaches an open shadow root by default', () => {
        const attach = vi.spyOn(HTMLElement.prototype, 'attachShadow');

        new CardComponent();

        expect(attach).toHaveBeenCalledWith({ mode: 'open' });
        attach.mockRestore();
    });

    it('passes its `shadowOptions` to attachShadow()', () => {
        // jsdom does not implement `delegatesFocus`, so look at the call.
        const attach = vi.spyOn(HTMLElement.prototype, 'attachShadow');

        new DelegatingComponent();

        expect(attach).toHaveBeenCalledWith({
            mode: 'open',
            delegatesFocus: true,
        });
        attach.mockRestore();
    });

    describe('addContent', () => {
        it('appends to the host, for the default slot', () => {
            const element = mount(el('a'));

            element.addContent(el('b'));

            expect(Array.from(element.children, (c) => c.id)).toEqual([
                'a',
                'b',
            ]);
        });

        it('appends to the host with the slot name, for a named slot', () => {
            const element = mount();
            const node = el('f');

            element.addContent(node, 'footer');

            expect(node.parentElement).toBe(element);
            expect(node.slot).toBe('footer');
        });

        it('waits for the first render', () => {
            const element = new CardComponent();
            const node = el('late');

            element.addContent(node);
            expect(node.isConnected).toBe(false);
            document.body.append(element);

            expect(node.parentElement).toBe(element);
        });

        it('does not add the node when the slot does not exist, and warns', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const element = mount();
            const node = el('x');

            element.addContent(node, 'nope');

            expect(node.isConnected).toBe(false);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('slot "nope"');
            warn.mockRestore();
        });

        it('does not add a text node to a named slot, and warns', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const element = mount();

            element.addContent(document.createTextNode('hi'), 'footer');

            expect(element.childNodes).toHaveLength(0);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('text node');
            warn.mockRestore();
        });

        it('adds a text node to the default slot', () => {
            const element = mount();

            element.addContent(document.createTextNode('hi'));

            expect(element.textContent).toBe('hi');
        });
    });

    describe('styles', () => {
        /** The CSS the shadow root has, whichever way it got it. */
        const cssOf = (element: Element): string[] => {
            const root = element.shadowRoot!;
            const adopted = Array.from(root.adoptedStyleSheets ?? [], (s) =>
                Array.from(s.cssRules, (rule) => rule.cssText).join('')
            );
            const inline = Array.from(
                root.querySelectorAll('style'),
                (s) => s.textContent ?? ''
            );
            return [...adopted, ...inline];
        };

        it('gives the shadow root its styles', () => {
            const element = mount();

            const css = cssOf(element);

            expect(css).toHaveLength(1);
            expect(css[0].replace(/\s+/g, '')).toContain('.box{color:red;}');
        });

        it('keeps the style out of the elems and the host', () => {
            const element = mount();

            expect(element.querySelector('style')).toBeNull();
            expect(Object.keys(element.elems)).toEqual(['box']);
        });

        it('shares one sheet between instances when the browser can adopt them', () => {
            const first = mount();
            const second = mount();

            const [a, b] = [first, second].map(
                (element) => element.shadowRoot!.adoptedStyleSheets ?? []
            );

            if (a.length === 0) return; // This browser gives each its own.
            expect(a[0]).toBe(b[0]);
        });

        it('adds no style to a component that has none', () => {
            const element = document.body.appendChild(
                new DelegatingComponent()
            );

            expect(cssOf(element)).toEqual([]);
        });
    });
});
