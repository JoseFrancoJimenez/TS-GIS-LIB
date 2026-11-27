// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebComponent } from '@/components';

class TestComponent extends WebComponent<{ item: HTMLElement }> {
    beforeRenderSpy = vi.fn();
    afterRenderSpy = vi.fn();

    // Overridden so render() is only triggered explicitly in each test.
    override connectedCallback(): void {}

    override beforeRender(): void {
        this.beforeRenderSpy();
    }

    override afterRender(): void {
        this.afterRenderSpy();
    }
}

customElements.define('wc-test-component', TestComponent);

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

    it('rebuilds the DOM when forceRender is true', () => {
        const element = create();

        element.render('<div data-elem="item">first</div>');
        const firstItem = element.elems.item;

        element.render('<div data-elem="item">second</div>', true);

        expect(element.elems.item).not.toBe(firstItem);
        expect(element.elems.item.textContent).toBe('second');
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

    it('calls beforeRender()/afterRender() again on a forced render()', () => {
        const element = create();
        element.render('<div data-elem="item">first</div>');
        element.beforeRenderSpy.mockClear();
        element.afterRenderSpy.mockClear();

        element.render('<div data-elem="item">second</div>', true);

        expect(element.beforeRenderSpy).toHaveBeenCalledTimes(1);
        expect(element.afterRenderSpy).toHaveBeenCalledTimes(1);
    });
});
