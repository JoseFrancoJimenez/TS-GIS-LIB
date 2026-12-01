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
        const keepAll = (): boolean => true;

        it('dispatches filterChanged with the layer and what filters it', () => {
            const state = create();
            const heard = vi.fn();
            state.on('filterChanged', heard);

            state.updateFilter({ layerId: 'a', filterFn: keepAll });

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                layerId: 'a',
                filterFn: keepAll,
            });
        });

        it('dispatches the reset of a filter', () => {
            const state = create();
            const heard = vi.fn();
            state.on('filterChanged', heard);

            state.updateFilter({ layerId: 'b', reset: true });

            expect(heard).toHaveBeenCalledWith({ layerId: 'b', reset: true });
        });

        it('keeps nothing: it is something to do, not something to read', () => {
            const state = create();

            state.updateFilter({ layerId: 'a', filterFn: keepAll });

            expect(state.getLayer('a')).toEqual(create().getLayer('a'));
        });

        it('throws for a layer that is not there, and dispatches nothing', () => {
            const state = create();
            const heard = vi.fn();
            state.on('filterChanged', heard);

            expect(() =>
                state.updateFilter({ layerId: 'nope', reset: true })
            ).toThrow('Layer "nope" is not in the state.');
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
