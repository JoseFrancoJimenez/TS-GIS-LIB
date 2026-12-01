// @vitest-environment jsdom
import TileLayer from 'ol/layer/Tile.js';
import XYZ from 'ol/source/XYZ.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from './stub-resize-observer';
import { OlLibMap } from '@/components/mapping/openLayers/olLibMap';

beforeEach(stubResizeObserver);

afterEach(() => {
    vi.unstubAllGlobals();
});

const create = (): OlLibMap =>
    new OlLibMap({ center: [-106.3468, 56.1304], zoom: 4 });

describe('OlLibMap layers', () => {
    describe('retryLayer()', () => {
        it('has the source of the layer ask for what it has again', () => {
            const map = create();
            const source = new XYZ({ url: 'https://example.test/{z}/{x}/{y}' });
            const refresh = vi.spyOn(source, 'refresh');
            map.addLayer(new TileLayer({ source }), 'railways');

            map.retryLayer('railways');

            expect(refresh).toHaveBeenCalledTimes(1);
        });

        it('does nothing to the other layers', () => {
            const map = create();
            const retried = new XYZ({
                url: 'https://example.test/a/{z}/{x}/{y}',
            });
            const other = new XYZ({
                url: 'https://example.test/b/{z}/{x}/{y}',
            });
            const refreshOther = vi.spyOn(other, 'refresh');
            map.addLayer(new TileLayer({ source: retried }), 'a');
            map.addLayer(new TileLayer({ source: other }), 'b');

            map.retryLayer('a');

            expect(refreshOther).not.toHaveBeenCalled();
        });

        it('is fine with a layer that has no source', () => {
            const map = create();
            map.addLayer(new TileLayer(), 'empty');

            expect(() => map.retryLayer('empty')).not.toThrow();
        });

        it('throws if there is no such layer', () => {
            const map = create();

            expect(() => map.retryLayer('nothing')).toThrow(
                'Layer "nothing" is not found on the map.'
            );
        });
    });
});
