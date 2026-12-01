// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

class TestComponent extends WebComponent<{ item: HTMLElement }> {
    beforeRenderSpy = vi.fn();
    afterRenderSpy = vi.fn();

    // Overridden so render() is only triggered explicitly in each test.
    override connectedCallback(): void {}

    run(task: () => void): void {
        this.whenRendered(task);
    }

    override beforeRender(): void {
        this.beforeRenderSpy();
    }

    override afterRender(): void {
        this.afterRenderSpy();
    }
}

customElements.define('wc-test-component', TestComponent);

/** Has a named slot and a default slot. */
class SlotComponent extends WebComponent<{ body: HTMLElement }> {
    idsInBodyAfterRender: string[] = [];

    override afterRender(): void {
        this.idsInBodyAfterRender = Array.from(
            this.elems.body.children,
            (child) => child.id
        );
    }

    override html(): string {
        return `
            <header data-elem="title" data-slot="title"></header>
            <main data-elem="body" data-slot></main>
        `;
    }
}

/** Has no slots at all. */
class PlainComponent extends WebComponent {
    override html(): string {
        return '<div></div>';
    }
}

customElements.define('wc-slot-component', SlotComponent);
customElements.define('wc-plain-component', PlainComponent);

/** Sets a root class and records whether it is there in `afterRender()`. */
class RootedComponent extends WebComponent {
    static readonly rootClass: RootClasses = 'rooted';
    hadClassInAfterRender = false;

    override afterRender(): void {
        this.hadClassInAfterRender = this.classList.contains('rooted');
    }

    override html(): string {
        return '<div></div>';
    }
}

/** Inherits the root class without declaring one. */
class InheritingComponent extends RootedComponent {}

/** Lists the classes of the component it extends and its own. */
class ExtendingComponent extends RootedComponent {
    static readonly rootClass: RootClasses = ['rooted', 'extending', ''];
}

/** Has a control of its own that is disabled, and nothing else in it. */
class ControlsComponent extends WebComponent<{ own: HTMLButtonElement }> {
    override html(): string {
        return '<button data-elem="own" disabled></button>';
    }
}

/** Is one control: it disables it and is not made inert. */
class SingleControlComponent extends WebComponent<{ own: HTMLButtonElement }> {
    static readonly inertWhenDisabled: boolean = false;

    override html(): string {
        return '<button data-elem="own"></button>';
    }
}

customElements.define('wc-controls-component', ControlsComponent);
customElements.define('wc-single-control-component', SingleControlComponent);
customElements.define('wc-rooted-component', RootedComponent);
customElements.define('wc-inheriting-component', InheritingComponent);
customElements.define('wc-extending-component', ExtendingComponent);

const el = (id: string, slot?: string): HTMLElement => {
    const element = document.createElement('p');
    element.id = id;
    if (slot !== undefined) element.slot = slot;
    return element;
};

const create = (): TestComponent =>
    document.body.appendChild(new TestComponent());

afterEach(() => {
    document.body.replaceChildren();
});

describe('WebComponent', () => {
    it('is not rendered until render() is called', () => {
        const element = create();
        expect(element.rendered).toBe(false);
        expect(() => element.elems).toThrow(
            'elems accessed before render() was called.'
        );
    });

    it('builds the DOM and elems, and marks itself as rendered', () => {
        const element = create();

        element.render('<div data-elem="item">first</div>');

        expect(element.rendered).toBe(true);
        expect(element.elems.item.textContent).toBe('first');
    });

    it('ignores further render() calls once rendered', () => {
        const element = create();

        element.render('<div data-elem="item">first</div>');
        const firstItem = element.elems.item;

        element.render('<div data-elem="item">second</div>');

        expect(element.elems.item).toBe(firstItem);
        expect(element.elems.item.textContent).toBe('first');
    });

    it('calls beforeRender() and afterRender() around an actual render, in order', () => {
        const element = create();
        const calls: string[] = [];
        element.beforeRenderSpy.mockImplementation(() => calls.push('before'));
        element.afterRenderSpy.mockImplementation(() => calls.push('after'));

        element.render('<div data-elem="item">first</div>');

        expect(calls).toEqual(['before', 'after']);
    });

    it('does not call beforeRender()/afterRender() on a no-op render() call', () => {
        const element = create();
        element.render('<div data-elem="item">first</div>');
        element.beforeRenderSpy.mockClear();
        element.afterRenderSpy.mockClear();

        element.render('<div data-elem="item">second</div>');

        expect(element.beforeRenderSpy).not.toHaveBeenCalled();
        expect(element.afterRenderSpy).not.toHaveBeenCalled();
    });

    it('aborts the signal on cleanup() and then hands out a new live one', () => {
        const element = create();
        const first = element.abortSignal;

        element.cleanup();

        expect(first.aborted).toBe(true);
        expect(element.abortSignal.aborted).toBe(false);
        expect(element.abortSignal).not.toBe(first);
    });

    it('releases listeners registered with abortSignal on cleanup()', () => {
        const element = create();
        const onClick = vi.fn();
        element.addEventListener('click', onClick, {
            signal: element.abortSignal,
        });

        element.cleanup();
        element.click();

        expect(onClick).not.toHaveBeenCalled();
    });

    describe('whenRendered', () => {
        it('runs the task right away once rendered', () => {
            const element = create();
            element.render('<div data-elem="item"></div>');
            const task = vi.fn();

            element.run(task);

            expect(task).toHaveBeenCalledTimes(1);
        });

        it('waits for the first render and runs tasks in call order', () => {
            const element = create();
            const calls: string[] = [];
            element.afterRenderSpy.mockImplementation(() =>
                calls.push('afterRender')
            );

            element.run(() => calls.push('first'));
            element.run(() => calls.push('second'));
            expect(calls).toEqual([]);

            element.render('<div data-elem="item"></div>');

            expect(calls).toEqual(['afterRender', 'first', 'second']);
        });

        it('can use elems and runs each task only once', () => {
            const element = create();
            const task = vi.fn(() => element.elems.item);

            element.run(task);
            element.render('<div data-elem="item"></div>');
            element.render('<div data-elem="item"></div>');

            expect(task).toHaveBeenCalledTimes(1);
            expect(task).toHaveReturnedWith(element.elems.item);
        });
    });

    describe('slots', () => {
        const mount = (...children: Node[]): SlotComponent => {
            const element = new SlotComponent();
            element.append(...children);
            return document.body.appendChild(element);
        };

        const bodyIds = (element: SlotComponent): string[] =>
            Array.from(element.elems.body.children, (child) => child.id);

        it('sends each child to the slot it names, or to the default slot', () => {
            const element = mount(
                el('a'),
                el('t', 'title'),
                document.createTextNode('text'),
                el('b', '')
            );

            expect(
                Array.from(element.elems.body.childNodes, (node) =>
                    node instanceof Element ? node.id : node.textContent
                )
            ).toEqual(['a', 'text', 'b']);
            expect(element.querySelector('header')!.children[0].id).toBe('t');
            expect(element.children).toHaveLength(2);
        });

        it('has the slots filled when afterRender() runs', () => {
            const element = mount(el('a'), el('b'));

            expect(element.idsInBodyAfterRender).toEqual(['a', 'b']);
        });

        it('removes a child that asks for a slot that does not exist, and warns', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const lost = el('lost', 'footer');

            const element = mount(lost);

            expect(element.contains(lost)).toBe(false);
            expect(lost.isConnected).toBe(false);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('slot "footer"');
            warn.mockRestore();
        });

        it('removes the children of a component without a default slot, and warns', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const element = new PlainComponent();
            element.innerHTML = '  <b>hi</b>  ';

            document.body.append(element);

            expect(element.querySelector('b')).toBeNull();
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('default slot');
            warn.mockRestore();
        });

        describe('addContent', () => {
            it('appends to the default slot once rendered', () => {
                const element = mount(el('a'));

                element.addContent(el('b'));

                expect(bodyIds(element)).toEqual(['a', 'b']);
            });

            it('appends to a named slot', () => {
                const element = mount();

                element.addContent(el('t', 'title'), 'title');

                expect(element.querySelector('header')!.children[0].id).toBe(
                    't'
                );
            });

            it('waits for the first render, after the declared children', () => {
                const element = new SlotComponent();
                element.append(el('declared'));

                element.addContent(el('late'));
                document.body.append(element);

                expect(bodyIds(element)).toEqual(['declared', 'late']);
            });

            it('does not add the node to a slot that does not exist, and warns', () => {
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const element = mount();
                const node = el('x');

                element.addContent(node, 'nope');

                expect(node.isConnected).toBe(false);
                expect(warn).toHaveBeenCalledTimes(1);
                warn.mockRestore();
            });
        });
    });

    describe('rootClass', () => {
        it('adds the class to the host before afterRender() runs', () => {
            const element = document.body.appendChild(new RootedComponent());

            expect(element.classList.contains('rooted')).toBe(true);
            expect(element.hadClassInAfterRender).toBe(true);
        });

        it('is inherited by subclasses', () => {
            const element = document.body.appendChild(
                new InheritingComponent()
            );

            expect(element.classList.contains('rooted')).toBe(true);
        });

        it('adds every class of an array, ignoring empty ones', () => {
            const element = document.body.appendChild(new ExtendingComponent());

            expect([...element.classList].sort()).toEqual([
                'extending',
                'rooted',
                'web-component',
            ]);
        });

        it('adds only the base class when the component does not set one', () => {
            const element = document.body.appendChild(new PlainComponent());

            expect([...element.classList]).toEqual(['web-component']);
        });

        it('keeps the classes the host already had', () => {
            const element = new RootedComponent();
            element.classList.add('mine');

            document.body.append(element);

            expect([...element.classList]).toEqual([
                'mine',
                'web-component',
                'rooted',
            ]);
        });
    });

    describe('disabled', () => {
        /** The attribute is watched: it takes a microtask to be followed. */
        const settle = (): Promise<void> => Promise.resolve();

        it('is the attribute, and is not there by default', () => {
            const element = document.body.appendChild(new PlainComponent());
            expect(element.disabled).toBe(false);

            element.disabled = true;
            expect(element.hasAttribute('disabled')).toBe(true);
            expect(element.disabled).toBe(true);

            element.disabled = false;
            expect(element.hasAttribute('disabled')).toBe(false);
        });

        it('makes the whole component inert, at once when it is the property', () => {
            const element = document.body.appendChild(new PlainComponent());

            element.disabled = true;
            expect(element.hasAttribute('inert')).toBe(true);

            element.disabled = false;
            expect(element.hasAttribute('inert')).toBe(false);
        });

        it('follows the attribute too, when it is set or removed with the DOM', async () => {
            const element = document.body.appendChild(new PlainComponent());

            element.setAttribute('disabled', '');
            await settle();
            expect(element.hasAttribute('inert')).toBe(true);

            element.removeAttribute('disabled');
            await settle();
            expect(element.hasAttribute('inert')).toBe(false);
        });

        it('is inert when it renders if it was disabled before: in the markup or by the property', () => {
            const marked = new PlainComponent();
            marked.setAttribute('disabled', '');
            const set = new PlainComponent();
            set.disabled = true;

            document.body.append(marked, set);

            expect(marked.hasAttribute('inert')).toBe(true);
            expect(set.hasAttribute('inert')).toBe(true);
        });

        it('leaves what is inside as it is: a control that was disabled still is when it is enabled', async () => {
            const element = document.body.appendChild(new ControlsComponent());

            element.disabled = true;
            element.disabled = false;
            await settle();

            expect(element.elems.own.disabled).toBe(true);
        });

        it('is not made inert by a component that is one control, which disables its own', async () => {
            const element = document.body.appendChild(
                new SingleControlComponent()
            );

            element.disabled = true;
            element.setAttribute('disabled', '');
            await settle();

            expect(element.disabled).toBe(true);
            expect(element.hasAttribute('inert')).toBe(false);
        });
    });

    describe('base class', () => {
        it('is on every component: the base stylesheet makes `hidden` work through it', () => {
            const rooted = document.body.appendChild(new RootedComponent());
            const plain = document.body.appendChild(new PlainComponent());

            expect(rooted.classList.contains('web-component')).toBe(true);
            expect(plain.classList.contains('web-component')).toBe(true);
        });
    });
});
