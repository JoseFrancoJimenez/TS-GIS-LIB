// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { syncAccessibleName } from '@/utils/dom';

const setup = (hostAttrs: Record<string, string> = {}) => {
    const host = document.createElement('div');
    for (const [name, value] of Object.entries(hostAttrs)) {
        host.setAttribute(name, value);
    }
    return { host, control: document.createElement('button') };
};

describe('syncAccessibleName', () => {
    it('uses the explicit aria-label first', () => {
        const { host, control } = setup({ 'aria-label': 'Close', title: 'T' });
        syncAccessibleName(host, control, false, 'Default');
        expect(control.getAttribute('aria-label')).toBe('Close');
    });

    it('falls back to the title, then the default label, without visible text', () => {
        const titled = setup({ title: 'Layer' });
        syncAccessibleName(titled.host, titled.control, false, 'Default');
        expect(titled.control.getAttribute('aria-label')).toBe('Layer');

        const bare = setup();
        syncAccessibleName(bare.host, bare.control, false, 'Default');
        expect(bare.control.getAttribute('aria-label')).toBe('Default');
    });

    it('removes aria-label when visible text names the control', () => {
        const { host, control } = setup();
        control.setAttribute('aria-label', 'stale');
        syncAccessibleName(host, control, true, 'Default');
        expect(control.hasAttribute('aria-label')).toBe(false);
    });

    it('mirrors the host title onto the control', () => {
        const { host, control } = setup({ title: 'Tip' });
        syncAccessibleName(host, control, true, 'Default');
        expect(control.title).toBe('Tip');
    });
});
