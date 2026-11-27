// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { BaseLibMap } from '@/components/mapping/baseLibMap';
import { MapUIShell } from '@/ui/mapShell/map-shell';

class FakeMap extends BaseLibMap {
    target: HTMLElement | null = null;

    protected setTarget(target: HTMLElement | null): void {
        this.target = target;
    }
}

afterEach(() => {
    document.body.replaceChildren();
});

describe('BaseLibMap.mount', () => {
    it('creates its own shell inside a plain element and binds the canvas', () => {
        const host = document.body.appendChild(document.createElement('div'));
        const map = new FakeMap();

        map.mount(host);

        expect(host.querySelector(MapUIShell.tagName)).toBe(map.shell);
        expect(map.target).toBe(map.shell.elems.map);
    });

    it('reuses a shell passed as target', () => {
        const shell = document.body.appendChild(new MapUIShell());
        const map = new FakeMap();

        map.mount(shell);

        expect(map.shell).toBe(shell);
        expect(document.querySelectorAll(MapUIShell.tagName)).toHaveLength(1);
        expect(map.target).toBe(shell.elems.map);
    });

    it('resolves a selector target', () => {
        const host = document.body.appendChild(document.createElement('div'));
        host.id = 'host';
        const map = new FakeMap();

        map.mount('#host');

        expect(host.contains(map.shell)).toBe(true);
        expect(() => new FakeMap().mount('#missing')).toThrow(/not found/);
    });

    it('rejects a host that is not attached to the DOM', () => {
        const host = document.createElement('div');

        expect(() => new FakeMap().mount(host)).toThrow(/attached to the DOM/);
    });

    it('says the shell is the one to attach when it is not in the DOM', () => {
        const shell = new MapUIShell();

        expect(() => new FakeMap().mount(shell)).toThrow(
            /MapUIShell renders when it is attached/
        );
    });

    it('lets callers add overlay content through the shell', () => {
        const host = document.body.appendChild(document.createElement('div'));
        const map = new FakeMap();
        const widget = document.createElement('span');

        map.mount(host);
        map.shell.addContent(widget, 'topLeft');

        expect(map.shell.elems.topLeft.contains(widget)).toBe(true);
    });

    it('throws when the shell is requested before mount', () => {
        expect(() => new FakeMap().shell).toThrow(/before mount/);
    });
});

describe('BaseLibMap.unmount', () => {
    it('removes an owned shell and releases the canvas', () => {
        const host = document.body.appendChild(document.createElement('div'));
        const map = new FakeMap();
        map.mount(host);

        map.unmount();

        expect(host.querySelector(MapUIShell.tagName)).toBeNull();
        expect(map.target).toBeNull();
        expect(() => map.shell).toThrow();
    });

    it('keeps a shell supplied by the caller', () => {
        const shell = document.body.appendChild(new MapUIShell());
        const map = new FakeMap();
        map.mount(shell);

        map.unmount();

        expect(shell.isConnected).toBe(true);
        expect(map.target).toBeNull();
    });

    it('remounting replaces the previous owned shell', () => {
        const first = document.body.appendChild(document.createElement('div'));
        const second = document.body.appendChild(document.createElement('div'));
        const map = new FakeMap();

        map.mount(first);
        map.mount(second);

        expect(first.querySelector(MapUIShell.tagName)).toBeNull();
        expect(second.contains(map.shell)).toBe(true);
    });
});
