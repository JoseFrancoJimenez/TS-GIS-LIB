// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { TileLayerConfig } from '../../examples/app/config/config.types';
import { AppState, State } from '../../examples/app/state';

const layer = (
    id: string,
    extra: Partial<TileLayerConfig> = {}
): TileLayerConfig => ({
    type: 'tile',
    id,
    label: id.toUpperCase(),
    source: { type: 'xyz', url: `https://example.com/${id}/{z}/{x}/{y}` },
    ...extra,
});

/** A state with three layers: a is on, b is off and c does not say. */
const create = (): State => {
    const state = new State();
    state.initializeLayers([
        layer('a', { visible: true }),
        layer('b', { visible: false }),
        layer('c'),
    ]);
    return state;
};

describe('the state of the app', () => {
    describe('the layers', () => {
        it('has the layers it is given, by id, in the order it is given them', () => {
            const state = create();

            expect([...state.getLayers().keys()]).toEqual(['a', 'b', 'c']);
            expect(state.getLayerOrder()).toEqual(['a', 'b', 'c']);
        });

        it('has the config of a layer', () => {
            const state = create();

            expect(state.getLayer('b')).toMatchObject({
                type: 'tile',
                id: 'b',
                label: 'B',
                source: {
                    type: 'xyz',
                    url: 'https://example.com/b/{z}/{x}/{y}',
                },
            });
        });

        it('has a layer on unless its config says it is not', () => {
            const state = create();

            expect(state.getLayer('a').visible).toBe(true);
            expect(state.getLayer('b').visible).toBe(false);
            expect(state.getLayer('c').visible).toBe(true);
        });

        it('has nothing at the start', () => {
            const state = new State();

            expect(state.getLayers().size).toBe(0);
            expect(state.getLayerOrder()).toEqual([]);
        });

        it('replaces the layers it had when it is given others', () => {
            const state = create();

            state.initializeLayers([layer('x'), layer('y')]);

            expect(state.getLayerOrder()).toEqual(['x', 'y']);
            expect(() => state.getLayer('a')).toThrow();
        });

        it('throws for a layer that is not there', () => {
            const state = create();

            expect(() => state.getLayer('nothing')).toThrow(/nothing/);
        });

        it('gives copies: changing what it gives does not change it', () => {
            const state = create();

            state.getLayer('a').label = 'changed';
            state.getLayers().get('a')!.visible = false;
            state.getLayerOrder().reverse();

            expect(state.getLayer('a').label).toBe('A');
            expect(state.getLayer('a').visible).toBe(true);
            expect(state.getLayerOrder()).toEqual(['a', 'b', 'c']);
        });

        it('does not change what it was given', () => {
            const given = [layer('a', { visible: false }), layer('b')];
            const copy = structuredClone(given);
            const state = new State();

            state.initializeLayers(given);
            state.updateLayerVisibility({ layerId: 'a', visible: true });
            state.updateLayerOrder({ order: ['b', 'a'] });

            expect(given).toEqual(copy);
        });
    });

    describe('turning a layer on or off', () => {
        it('is what getLayer says afterwards', () => {
            const state = create();

            state.updateLayerVisibility({ layerId: 'a', visible: false });
            state.updateLayerVisibility({ layerId: 'b', visible: true });

            expect(state.getLayer('a').visible).toBe(false);
            expect(state.getLayer('b').visible).toBe(true);
        });

        it('dispatches layerVisibilityChanged with the layer and what it is now', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerVisibilityChanged', heard);

            state.updateLayerVisibility({ layerId: 'a', visible: false });

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                layerId: 'a',
                visible: false,
            });
        });

        it('dispatches nothing for a layer that is as it is', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerVisibilityChanged', heard);

            state.updateLayerVisibility({ layerId: 'a', visible: true });
            state.updateLayerVisibility({ layerId: 'b', visible: false });

            expect(heard).not.toHaveBeenCalled();
        });

        it('throws for a layer that is not there, and dispatches nothing', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerVisibilityChanged', heard);

            expect(() =>
                state.updateLayerVisibility({
                    layerId: 'nothing',
                    visible: true,
                })
            ).toThrow(/nothing/);
            expect(heard).not.toHaveBeenCalled();
        });

        it('does not change the order', () => {
            const state = create();

            state.updateLayerVisibility({ layerId: 'a', visible: false });

            expect(state.getLayerOrder()).toEqual(['a', 'b', 'c']);
        });

        it('is not heard by a handler that was removed', () => {
            const state = create();
            const heard = vi.fn();
            const subscription = state.on('layerVisibilityChanged', heard);

            subscription.remove();
            state.updateLayerVisibility({ layerId: 'a', visible: false });

            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('filtering a layer', () => {
        it('has no layer filtered at the start', () => {
            const state = create();

            expect(state.getFilter('a')).toBeUndefined();
            expect(state.getFilters().size).toBe(0);
        });

        it('is what getFilter says afterwards, and getFilters', () => {
            const state = create();

            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });

            expect(state.getFilter('a')).toEqual({ lower: 1, upper: 5 });
            expect(state.getFilter('b')).toBeUndefined();
            expect([...state.getFilters()]).toEqual([
                ['a', { lower: 1, upper: 5 }],
            ]);
        });

        it('dispatches filterChanged with the layer and how it is filtered', () => {
            const state = create();
            const heard = vi.fn();
            state.on('filterChanged', heard);

            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });
        });

        it('takes the filter off with null, and dispatches it', () => {
            const state = create();
            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });
            const heard = vi.fn();
            state.on('filterChanged', heard);

            state.updateFilter({ layerId: 'a', filter: null });

            expect(state.getFilter('a')).toBeUndefined();
            expect(heard).toHaveBeenCalledWith({ layerId: 'a', filter: null });
        });

        it('dispatches nothing for a filter that is as it is', () => {
            const state = create();
            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });
            const heard = vi.fn();
            state.on('filterChanged', heard);

            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });
            state.updateFilter({ layerId: 'b', filter: null });

            expect(heard).not.toHaveBeenCalled();
        });

        it('dispatches it again when the range changes', () => {
            const state = create();
            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });
            const heard = vi.fn();
            state.on('filterChanged', heard);

            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 6 },
            });

            expect(heard).toHaveBeenCalledTimes(1);
            expect(state.getFilter('a')).toEqual({ lower: 1, upper: 6 });
        });

        it('lists the filters in the order the layers were filtered, and a layer filtered again keeps its place', () => {
            const state = create();
            state.updateFilter({
                layerId: 'b',
                filter: { lower: 0, upper: 1 },
            });
            state.updateFilter({
                layerId: 'a',
                filter: { lower: 0, upper: 2 },
            });

            state.updateFilter({
                layerId: 'b',
                filter: { lower: 0, upper: 3 },
            });

            expect([...state.getFilters().keys()]).toEqual(['b', 'a']);
        });

        it('gives copies: changing what it gives does not change it', () => {
            const state = create();
            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });

            state.getFilter('a')!.lower = 99;
            state.getFilters().get('a')!.upper = 99;

            expect(state.getFilter('a')).toEqual({ lower: 1, upper: 5 });
        });

        it('keeps its own copy of what it is given', () => {
            const state = create();
            const filter = { lower: 1, upper: 5 };
            state.updateFilter({ layerId: 'a', filter });

            filter.upper = 99;

            expect(state.getFilter('a')).toEqual({ lower: 1, upper: 5 });
        });

        it('has the filters of a layer that is given again taken off', () => {
            const state = create();
            state.updateFilter({
                layerId: 'a',
                filter: { lower: 1, upper: 5 },
            });

            state.initializeLayers([layer('a')]);

            expect(state.getFilter('a')).toBeUndefined();
        });

        it('throws for a layer that is not there, and dispatches nothing', () => {
            const state = create();
            const heard = vi.fn();
            state.on('filterChanged', heard);

            expect(() =>
                state.updateFilter({ layerId: 'nope', filter: null })
            ).toThrow('Layer "nope" is not in the state.');
            expect(() => state.getFilter('nope')).toThrow(
                'Layer "nope" is not in the state.'
            );
            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('a layer that could not be loaded', () => {
        it('has no layer failed at the start', () => {
            const state = create();

            expect(state.isLayerFailed('a')).toBe(false);
            expect(state.getFailedLayers()).toEqual([]);
        });

        it('is what isLayerFailed and getFailedLayers say afterwards', () => {
            const state = create();

            state.updateLayerFailed({ layerId: 'c', failed: true });
            state.updateLayerFailed({ layerId: 'a', failed: true });

            expect(state.isLayerFailed('a')).toBe(true);
            expect(state.isLayerFailed('b')).toBe(false);
            expect(state.getFailedLayers()).toEqual(['a', 'c']);
        });

        it('dispatches layerFailedChanged with the layer and whether it failed', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerFailedChanged', heard);

            state.updateLayerFailed({ layerId: 'a', failed: true });
            state.updateLayerFailed({ layerId: 'a', failed: false });

            expect(heard.mock.calls).toEqual([
                [{ layerId: 'a', failed: true }],
                [{ layerId: 'a', failed: false }],
            ]);
        });

        it('dispatches nothing for a layer that is as it is', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerFailedChanged', heard);

            state.updateLayerFailed({ layerId: 'a', failed: false });
            state.updateLayerFailed({ layerId: 'a', failed: true });
            state.updateLayerFailed({ layerId: 'a', failed: true });

            expect(heard).toHaveBeenCalledTimes(1);
        });

        it('has the failures of a layer that is given again taken off', () => {
            const state = create();
            state.updateLayerFailed({ layerId: 'a', failed: true });

            state.initializeLayers([layer('a')]);

            expect(state.getFailedLayers()).toEqual([]);
        });

        it('throws for a layer that is not there, and dispatches nothing', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerFailedChanged', heard);

            expect(() =>
                state.updateLayerFailed({ layerId: 'nope', failed: true })
            ).toThrow('Layer "nope" is not in the state.');
            expect(() => state.isLayerFailed('nope')).toThrow(
                'Layer "nope" is not in the state.'
            );
            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('asking for a layer to be loaded again', () => {
        it('dispatches layerRetryRequested with the layer', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerRetryRequested', heard);

            state.retryLayer('a');

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ layerId: 'a' });
        });

        it('dispatches it every time: it is a thing to do, not something that changes', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerRetryRequested', heard);

            state.retryLayer('a');
            state.retryLayer('a');

            expect(heard).toHaveBeenCalledTimes(2);
        });

        it('keeps nothing, and does not say the layer loaded', () => {
            const state = create();
            state.updateLayerFailed({ layerId: 'a', failed: true });
            const heard = vi.fn();
            state.on('layerFailedChanged', heard);

            state.retryLayer('a');

            expect(state.isLayerFailed('a')).toBe(true);
            expect(heard).not.toHaveBeenCalled();
        });

        it('throws for a layer that is not there, and dispatches nothing', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerRetryRequested', heard);

            expect(() => state.retryLayer('nope')).toThrow(
                'Layer "nope" is not in the state.'
            );
            expect(heard).not.toHaveBeenCalled();
        });
    });

    describe('the order', () => {
        it('is what getLayerOrder says afterwards, and the order of getLayers', () => {
            const state = create();

            state.updateLayerOrder({ order: ['c', 'a', 'b'] });

            expect(state.getLayerOrder()).toEqual(['c', 'a', 'b']);
            expect([...state.getLayers().keys()]).toEqual(['c', 'a', 'b']);
        });

        it('dispatches layerOrderChanged with the order', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerOrderChanged', heard);

            state.updateLayerOrder({ order: ['b', 'c', 'a'] });

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ order: ['b', 'c', 'a'] });
        });

        it('dispatches a copy: changing it does not change the order', () => {
            const state = create();
            state.on('layerOrderChanged', ({ order }) => order.reverse());

            state.updateLayerOrder({ order: ['b', 'c', 'a'] });

            expect(state.getLayerOrder()).toEqual(['b', 'c', 'a']);
        });

        it('keeps its own copy of what it is given', () => {
            const state = create();
            const order = ['c', 'b', 'a'];

            state.updateLayerOrder({ order });
            order.reverse();

            expect(state.getLayerOrder()).toEqual(['c', 'b', 'a']);
        });

        it('dispatches nothing for the order it already has', () => {
            const state = create();
            const heard = vi.fn();
            state.on('layerOrderChanged', heard);

            state.updateLayerOrder({ order: ['a', 'b', 'c'] });

            expect(heard).not.toHaveBeenCalled();
        });

        it.each([
            ['a layer is missing', ['a', 'b']],
            ['there is a layer more', ['a', 'b', 'c', 'd']],
            ['a layer is not one of them', ['a', 'b', 'x']],
            ['a layer is twice', ['a', 'a', 'b']],
            ['it is empty', []],
        ])('throws when %s, and changes nothing', (_name, order) => {
            const state = create();
            const heard = vi.fn();
            state.on('layerOrderChanged', heard);

            expect(() => state.updateLayerOrder({ order })).toThrow(
                /each of the layers once/
            );

            expect(state.getLayerOrder()).toEqual(['a', 'b', 'c']);
            expect(heard).not.toHaveBeenCalled();
        });

        it('does not change which layers are on', () => {
            const state = create();

            state.updateLayerOrder({ order: ['c', 'b', 'a'] });

            expect(state.getLayer('a').visible).toBe(true);
            expect(state.getLayer('b').visible).toBe(false);
        });
    });

    describe('AppState', () => {
        it('is a state, shared by the app', () => {
            expect(AppState).toBeInstanceOf(State);
        });
    });
});
