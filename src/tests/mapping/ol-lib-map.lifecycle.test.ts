// @vitest-environment jsdom
import type OLMap from 'ol/Map.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import { OlLibMap } from '@/components/mapping';
import { MapUIShell } from '@/ui/mapShell';

beforeEach(stubResizeObserver);

afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

/** A map that is not drawn (jsdom has no canvas), and lets a test reach OpenLayers. */
class ProbeMap extends OlLibMap {
    protected override setTarget(): void {}

    openLayers(): OLMap {
        return this.olMap;
    }
}

const create = (): ProbeMap =>
    new ProbeMap({ center: [-106.3468, 56.1304], zoom: 4 });

/** The map, mounted in an element of the page. */
const mounted = () => {
    const host = document.body.appendChild(document.createElement('div'));
    const map = create();
    map.mount(host);
    return { map, host };
};

describe('OlLibMap destroy()', () => {
    it('takes the map out of the page: the shell it made goes away', () => {
        const { map, host } = mounted();
        expect(host.querySelector(MapUIShell.tagName)).not.toBeNull();

        map.destroy();

        expect(host.querySelector(MapUIShell.tagName)).toBeNull();
    });

    it('leaves a shell that it was given where it was', () => {
        const shell = document.body.appendChild(new MapUIShell());
        const map = create();
        map.mount(shell);

        map.destroy();

        expect(document.body.contains(shell)).toBe(true);
    });

    it('disposes the map of OpenLayers', () => {
        const map = create();
        const dispose = vi.spyOn(map.openLayers(), 'dispose');

        map.destroy();

        expect(dispose).toHaveBeenCalledTimes(1);
    });

    it('stops following what the layers load', () => {
        const map = create();
        const onBusy = vi.fn();
        map.on('busy', onBusy);
        const source = map.createVectorLayer('points', {}, true).getSource()!;

        map.destroy();
        source.dispatchEvent('featuresloadstart');

        expect(onBusy).not.toHaveBeenCalled();
    });

    it('does nothing the second time, and is fine for a map that was never mounted', () => {
        const map = create();

        map.destroy();

        expect(() => map.destroy()).not.toThrow();
    });
});
