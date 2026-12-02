// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Switch } from '@/ui/switch';
import { appConfig } from '../../examples/app/config/config';
import { State } from '../../examples/app/state';
import { LayersToc } from '../../examples/app/ui/layers-toc';
import type { GisToc } from '@/widgets/gisToc';

/** A toc that has the state it is given, before it is in the page. */
const connected = (state: State): LayersToc => {
    const toc = new LayersToc();
    toc.state = state;
    return toc;
};

/**
 * Says to the state that the layers that fail now are these and no others, as
 * `AppMap` does with what the map says.
 */
const failing = (state: State, ...layerIds: string[]): void => {
    for (const layerId of state.getLayerOrder()) {
        state.updateLayerFailed({
            layerId,
            failed: layerIds.includes(layerId),
        });
    }
};

const create = (
    state: State = freshState()
): {
    toc: GisToc;
    state: State;
    fail: (...layerIds: string[]) => void;
} => {
    const toc = connected(state);
    document.body.append(toc);
    return { toc, state, fail: (...layerIds) => failing(state, ...layerIds) };
};

const freshState = (): State => {
    const state = new State();
    state.initializeLayers(appConfig.layers);
    return state;
};

const li = (toc: GisToc, id: string): HTMLElement =>
    toc.querySelector(`li[data-id="${id}"]`) as HTMLElement;

const switchOf = (toc: GisToc, id: string): Switch =>
    li(toc, id).querySelector('switch-component') as Switch;

const rowsOf = (toc: GisToc): string[] =>
    [...toc.querySelectorAll<HTMLElement>('li[data-id]')].map(
        (each) => each.dataset.id as string
    );

afterEach(() => {
    document.body.replaceChildren();
});

describe('the table of contents of the app', () => {
    describe('what it shows', () => {
        it('has the groups and the layers of the config, from the top', () => {
            const { toc } = create();

            expect(rowsOf(toc)).toEqual([
                'overlays',
                'earthquakes',
                'fire-weather-stations',
                'air-temperature',
                'railways',
                'base-maps',
                'topographic',
                'satellite',
                'night-lights',
            ]);
        });

        it('has the labels of the config', () => {
            const { toc } = create();

            expect(
                li(toc, 'overlays').querySelector('button')?.textContent?.trim()
            ).toBe('Overlays');
            expect(switchOf(toc, 'air-temperature').text).toBe(
                'Air temperature (forecast)'
            );
            expect(switchOf(toc, 'night-lights').text).toBe('Night lights');
        });

        it('has each layer on or off as the state says', () => {
            const { toc } = create();

            expect(switchOf(toc, 'topographic').checked).toBe(true);
            expect(switchOf(toc, 'satellite').checked).toBe(false);
            expect(switchOf(toc, 'railways').checked).toBe(true);
        });

        it('has them as the state says, which is not what the config said if it changed', () => {
            const state = freshState();
            state.updateLayerVisibility({
                layerId: 'satellite',
                visible: true,
            });
            state.updateLayerVisibility({
                layerId: 'railways',
                visible: false,
            });

            const { toc } = create(state);

            expect(switchOf(toc, 'satellite').checked).toBe(true);
            expect(switchOf(toc, 'railways').checked).toBe(false);
        });

        it('has the layers in the order the state draws them in', () => {
            const { toc, state } = create();

            const layers = state.getLayerOrder();
            expect(rowsOf(toc).filter((id) => layers.includes(id))).toEqual(
                layers
            );
        });

        it('cannot move a layer or a group: it has no handle and no buttons to do it', () => {
            const { toc } = create();

            expect(toc.querySelector('.gis-toc__handle')).toBeNull();
            expect(toc.querySelector('.gis-toc__move')).toBeNull();
        });

        it('opens the groups', () => {
            const { toc } = create();

            expect(toc.elems.list.expandedIds).toEqual([
                'overlays',
                'base-maps',
            ]);
        });

        it('throws when the layers are not in the state', () => {
            // A custom element reports what its callback throws, so it is called.
            expect(() => connected(new State()).connectedCallback()).toThrow(
                /not in the state/
            );
        });
    });

    describe('what the user does', () => {
        it('turning a layer on tells the state', () => {
            const { toc, state } = create();

            switchOf(toc, 'satellite').elems.control.click();

            expect(state.getLayer('satellite').visible).toBe(true);
        });

        it('turning a layer off tells the state', () => {
            const { toc, state } = create();

            switchOf(toc, 'topographic').elems.control.click();

            expect(state.getLayer('topographic').visible).toBe(false);
        });

        it('dispatches layerVisibilityChanged once for each change', () => {
            const { toc, state } = create();
            const heard = vi.fn();
            state.on('layerVisibilityChanged', heard);

            switchOf(toc, 'satellite').elems.control.click();

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({
                layerId: 'satellite',
                visible: true,
            });
        });
    });

    describe('what the state does', () => {
        it('flips the switch of a layer that is turned on from somewhere else', () => {
            const { toc, state } = create();

            state.updateLayerVisibility({
                layerId: 'night-lights',
                visible: true,
            });
            state.updateLayerVisibility({
                layerId: 'topographic',
                visible: false,
            });

            expect(switchOf(toc, 'night-lights').checked).toBe(true);
            expect(switchOf(toc, 'topographic').checked).toBe(false);
        });

        it('does not turn the layer on again when it is the toc that turned it on', () => {
            const { toc, state } = create();
            const heard = vi.fn();
            state.on('layerVisibilityChanged', heard);

            switchOf(toc, 'satellite').elems.control.click();
            state.updateLayerVisibility({
                layerId: 'satellite',
                visible: true,
            });

            expect(heard).toHaveBeenCalledTimes(1);
            expect(switchOf(toc, 'satellite').checked).toBe(true);
        });
    });

    describe('a layer that is filtered', () => {
        const [first, second] = appConfig.layers;

        /** The titles of the badges of a layer. */
        const badgesOf = (toc: GisToc, id: string): string[] =>
            [
                ...li(toc, id).querySelectorAll<HTMLElement>('.badges__badge'),
            ].map((badge) => badge.title);

        it('has no layer marked at the start', () => {
            const { toc } = create();

            expect(toc.querySelectorAll('.badges__badge')).toHaveLength(0);
        });

        it('is marked when the state filters it, and only that one', () => {
            const { toc, state } = create();

            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });

            expect(badgesOf(toc, first.id)).toEqual(['Filtered']);
            expect(badgesOf(toc, second.id)).toEqual([]);
        });

        it('has a mark that can be pressed: a button that opens its filter', () => {
            const { toc, state } = create();

            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });

            const badge = li(toc, first.id).querySelector('.badges__badge');
            expect(badge?.localName).toBe('button-component');
        });

        it('is marked once when the state filters it again', () => {
            const { toc, state } = create();

            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });
            state.updateFilter({
                layerId: first.id,
                filter: { lower: 2, upper: 6 },
            });

            expect(badgesOf(toc, first.id)).toEqual(['Filtered']);
        });

        it('is marked when it was filtered before the toc was made', () => {
            const state = freshState();
            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });

            const { toc } = create(state);

            expect(badgesOf(toc, first.id)).toEqual(['Filtered']);
            expect(badgesOf(toc, second.id)).toEqual([]);
        });

        it('is not marked when the state takes the filter off', () => {
            const { toc, state } = create();
            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });

            state.updateFilter({ layerId: first.id, filter: null });

            expect(badgesOf(toc, first.id)).toEqual([]);
        });

        it('has a mark for each layer that is filtered', () => {
            const { toc, state } = create();

            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });
            state.updateFilter({
                layerId: second.id,
                filter: { lower: 1, upper: 5 },
            });
            state.updateFilter({ layerId: first.id, filter: null });

            expect(badgesOf(toc, first.id)).toEqual([]);
            expect(badgesOf(toc, second.id)).toEqual(['Filtered']);
        });
    });

    describe('the marks of a layer that cannot be loaded', () => {
        const [first, second] = appConfig.layers;

        const badgesOf = (toc: GisToc, id: string): string[] =>
            [
                ...li(toc, id).querySelectorAll<HTMLElement>('.badges__badge'),
            ].map((badge) => badge.title);

        it('says it could not load, and only for the layers that fail', () => {
            const { toc, fail } = create();

            fail(first.id);

            expect(badgesOf(toc, first.id)).toEqual(['Could not load']);
            expect(badgesOf(toc, second.id)).toEqual([]);
        });

        it('has a mark that can be pressed: a button that takes to the pill of the layers that did not load', () => {
            const { toc, fail } = create();

            fail(first.id);

            const badge = li(toc, first.id).querySelector('.badges__badge');
            expect(badge?.localName).toBe('button-component');
        });

        it('takes the mark off when the layer loads', () => {
            const { toc, fail } = create();
            fail(first.id);

            fail();

            expect(badgesOf(toc, first.id)).toEqual([]);
        });

        it('keeps the mark of the filter of a layer that fails and loads', () => {
            const { toc, state, fail } = create();
            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });

            fail(first.id);
            expect(badgesOf(toc, first.id)).toEqual([
                'Filtered',
                'Could not load',
            ]);

            fail();
            expect(badgesOf(toc, first.id)).toEqual(['Filtered']);
        });
    });

    describe('a layer that cannot be loaded', () => {
        it('is disabled, and only that one', () => {
            const { toc, fail } = create();

            fail('railways');

            expect(switchOf(toc, 'railways').disabled).toBe(true);
            expect(switchOf(toc, 'air-temperature').disabled).toBe(false);
            expect(switchOf(toc, 'topographic').disabled).toBe(false);
        });

        it('is disabled with the others that failed too', () => {
            const { toc, fail } = create();

            fail('railways', 'satellite');

            expect(switchOf(toc, 'railways').disabled).toBe(true);
            expect(switchOf(toc, 'satellite').disabled).toBe(true);
        });

        it('is enabled again when it loads, and the ones that still fail stay disabled', () => {
            const { toc, fail } = create();
            fail('railways', 'satellite');

            fail('satellite');

            expect(switchOf(toc, 'railways').disabled).toBe(false);
            expect(switchOf(toc, 'satellite').disabled).toBe(true);
        });

        it('has every layer enabled when none fails', () => {
            const { toc, fail } = create();
            fail('railways');

            fail();

            for (const layer of appConfig.layers) {
                expect(switchOf(toc, layer.id).disabled).toBe(false);
            }
        });

        it('cannot be turned on or off by the user while it is disabled', () => {
            const { toc, state, fail } = create();
            fail('satellite');

            switchOf(toc, 'satellite').elems.control.click();

            expect(state.getLayer('satellite').visible).toBe(false);
        });

        it('is disabled, with its mark, when it had failed before the toc was made', () => {
            const state = freshState();
            state.updateLayerFailed({ layerId: 'railways', failed: true });

            const { toc } = create(state);

            expect(switchOf(toc, 'railways').disabled).toBe(true);
            expect(switchOf(toc, 'satellite').disabled).toBe(false);
            expect(
                li(toc, 'railways')
                    .querySelector('.badges__badge')
                    ?.getAttribute('aria-label')
            ).toBe('Could not load');
        });

        it('knows it from the state and from nothing else', () => {
            const { toc, state } = create();

            state.updateLayerFailed({ layerId: 'satellite', failed: true });
            expect(switchOf(toc, 'satellite').disabled).toBe(true);

            state.updateLayerFailed({ layerId: 'satellite', failed: false });
            expect(switchOf(toc, 'satellite').disabled).toBe(false);
        });
    });
});
