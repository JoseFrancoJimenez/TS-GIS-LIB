// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MapUIShell } from '@/ui/mapShell/map-shell';

afterEach(() => {
    document.body.replaceChildren();
});

describe('MapUIShell.addContent', () => {
    it('adds the element to the corner of the given position', () => {
        const shell = document.body.appendChild(new MapUIShell());
        const widget = document.createElement('div');

        shell.addContent(widget, 'topLeft');

        expect(shell.elems.topLeft.contains(widget)).toBe(true);
    });

    it('keeps the element added before the shell is connected', () => {
        const shell = new MapUIShell();
        const widget = document.createElement('div');

        shell.addContent(widget, 'bottomRight');
        document.body.append(shell);

        expect(shell.elems.bottomRight.contains(widget)).toBe(true);
    });

    it('adds to the manual corner when no position is given', () => {
        const shell = document.body.appendChild(new MapUIShell());
        const widget = document.createElement('div');

        shell.addContent(widget);

        expect(shell.elems.manual.contains(widget)).toBe(true);
    });

    it('puts children declared in HTML in the corner named by their slot', () => {
        const shell = new MapUIShell();
        const widget = document.createElement('div');
        widget.slot = 'bottomLeft';
        shell.append(widget);

        document.body.append(shell);

        expect(shell.elems.bottomLeft.contains(widget)).toBe(true);
    });

    it('puts a declared child without a slot in the manual corner', () => {
        const shell = new MapUIShell();
        const widget = document.createElement('div');
        shell.append(widget);

        document.body.append(shell);

        expect(shell.elems.manual.contains(widget)).toBe(true);
    });

    it('removes a declared child with an unknown slot, and warns', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const shell = new MapUIShell();
        const widget = document.createElement('div');
        widget.slot = 'middle';
        shell.append(widget);

        document.body.append(shell);

        expect(widget.isConnected).toBe(false);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('slot "middle"');
        warn.mockRestore();
    });
});
