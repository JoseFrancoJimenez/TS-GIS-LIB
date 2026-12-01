// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appConfig } from '../../examples/app/config/config';
import { State } from '../../examples/app/state';
import { LayerLoadErrors } from '../../examples/app/ui/layer-load-errors';
import { Button } from '@/ui/buttons';

const freshState = (): State => {
    const state = new State();
    state.initializeLayers(appConfig.layers);
    return state;
};

const [first, second] = appConfig.layers;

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

/**
 * The pill, connected to a state in which `failedAtStart` already fail.
 * `retried` is what the state is asked to retry.
 */
const create = (failedAtStart: string[] = [], state: State = freshState()) => {
    failing(state, ...failedAtStart);
    const retried = vi.fn();
    state.on('layerRetryRequested', retried);

    const loadErrors = new LayerLoadErrors();
    loadErrors.state = state;
    document.body.append(loadErrors);

    return {
        loadErrors,
        state,
        retried,
        fail: (...layerIds: string[]) => failing(state, ...layerIds),
    };
};

/** What it says of each layer that fails. */
const lines = (loadErrors: LayerLoadErrors): string[] =>
    [...loadErrors.querySelectorAll('.layer-load-errors__message')].map(
        (message) => message.textContent ?? ''
    );

/** The buttons that try a layer again, one for each line. */
const retryButtons = (loadErrors: LayerLoadErrors): Button[] => [
    ...loadErrors.querySelectorAll<Button>('.layer-load-errors__retry'),
];

const pillOf = (loadErrors: LayerLoadErrors) => loadErrors.elems.pill;

const statusOf = (loadErrors: LayerLoadErrors): string =>
    loadErrors.elems.status.textContent ?? '';

afterEach(() => {
    document.body.replaceChildren();
});

describe('LayerLoadErrors', () => {
    describe('while every layer loads', () => {
        it('is hidden, with no list and nothing said', () => {
            const { loadErrors } = create();

            expect(pillOf(loadErrors).hidden).toBe(true);
            expect(lines(loadErrors)).toEqual([]);
            expect(statusOf(loadErrors)).toBe('');
        });
    });

    describe('when a layer fails', () => {
        it('shows the pill, expanded, with a line that names the layer by its label', () => {
            const { loadErrors, fail } = create();

            fail(first.id);

            expect(pillOf(loadErrors).hidden).toBe(false);
            expect(pillOf(loadErrors).expanded).toBe(true);
            expect(lines(loadErrors)).toHaveLength(1);
            expect(lines(loadErrors)[0]).toContain(first.label);
        });

        it('says the failure to a screen reader', () => {
            const { loadErrors, fail } = create();

            fail(first.id);

            expect(statusOf(loadErrors)).toBe(lines(loadErrors)[0]);
        });

        it('has a line for each layer that fails, and says the newest', () => {
            const { loadErrors, fail } = create();

            fail(first.id);
            fail(first.id, second.id);

            expect(lines(loadErrors)).toHaveLength(2);
            expect(statusOf(loadErrors)).toContain(second.label);
        });

        it('shows the layers that were failing before it was connected', () => {
            const { loadErrors } = create([first.id]);

            expect(pillOf(loadErrors).hidden).toBe(false);
            expect(pillOf(loadErrors).expanded).toBe(true);
            expect(lines(loadErrors)[0]).toContain(first.label);
        });

        it('shows what it was connected to before it was in the page', () => {
            const state = freshState();
            failing(state, first.id);
            const loadErrors = new LayerLoadErrors();
            loadErrors.state = state;

            document.body.append(loadErrors);

            expect(pillOf(loadErrors).hidden).toBe(false);
            expect(lines(loadErrors)).toHaveLength(1);
        });
    });

    describe('the pill the user collapsed', () => {
        it('opens again for a new failure', () => {
            const { loadErrors, fail } = create();
            fail(first.id);
            pillOf(loadErrors).expanded = false;

            fail(first.id, second.id);

            expect(pillOf(loadErrors).expanded).toBe(true);
        });

        it('stays as the user left it when a layer loads', () => {
            const { loadErrors, fail } = create();
            fail(first.id, second.id);
            pillOf(loadErrors).expanded = false;

            fail(first.id);

            expect(pillOf(loadErrors).expanded).toBe(false);
            expect(lines(loadErrors)).toHaveLength(1);
        });

        it('opens again for a layer that fails again after it loaded', () => {
            const { loadErrors, fail } = create();
            fail(first.id);
            fail();
            pillOf(loadErrors).expanded = false;

            fail(first.id);

            expect(pillOf(loadErrors).expanded).toBe(true);
        });
    });

    describe('taking the user to a layer', () => {
        it('gives the focus to the button that tries that layer again, and not to another one', () => {
            const { loadErrors, fail } = create();
            fail(first.id, second.id);

            loadErrors.showLayer(second.id);

            const [firstRetry, secondRetry] = retryButtons(loadErrors);
            expect(document.activeElement).toBe(secondRetry.elems.control);
            expect(document.activeElement).not.toBe(firstRetry.elems.control);
        });

        it('opens the pill the user collapsed', () => {
            const { loadErrors, fail } = create();
            fail(first.id);
            pillOf(loadErrors).expanded = false;

            loadErrors.showLayer(first.id);

            expect(pillOf(loadErrors).expanded).toBe(true);
            expect(document.activeElement).toBe(
                retryButtons(loadErrors)[0].elems.control
            );
        });

        it('does nothing for a layer that did not fail: the pill stays as it was', () => {
            const { loadErrors, fail } = create();
            fail(first.id);
            pillOf(loadErrors).expanded = false;

            loadErrors.showLayer(second.id);

            expect(pillOf(loadErrors).expanded).toBe(false);
            expect(document.activeElement).toBe(document.body);
        });

        it('does not try the layer again: it takes the user there, and the user decides', () => {
            const { loadErrors, fail, retried } = create();
            fail(first.id);

            loadErrors.showLayer(first.id);

            expect(retried).not.toHaveBeenCalled();
        });
    });

    describe('when the layers load', () => {
        it('takes the line of a layer that loads away', () => {
            const { loadErrors, fail } = create();
            fail(first.id, second.id);

            fail(second.id);

            expect(lines(loadErrors)).toHaveLength(1);
            expect(lines(loadErrors)[0]).toContain(second.label);
        });

        it('hides when none fails any more, and says nothing', () => {
            const { loadErrors, fail } = create();
            fail(first.id);

            fail();

            expect(pillOf(loadErrors).hidden).toBe(true);
            expect(lines(loadErrors)).toEqual([]);
            expect(statusOf(loadErrors)).toBe('');
        });
    });

    describe('the button of a layer that fails', () => {
        it('has a button for each line, named for its layer', () => {
            const { loadErrors, fail } = create();

            fail(first.id, second.id);

            const buttons = retryButtons(loadErrors);
            expect(buttons).toHaveLength(2);
            expect(buttons[0].text).toBe('Try again');
            expect(buttons[0].title).toContain(first.label);
            expect(buttons[1].title).toContain(second.label);
        });

        it('asks the state for that layer to be loaded again, and only that one', () => {
            const { loadErrors, fail, retried } = create();
            fail(first.id, second.id);

            retryButtons(loadErrors)[1].click();

            expect(retried).toHaveBeenCalledTimes(1);
            expect(retried).toHaveBeenCalledWith({ layerId: second.id });
        });

        it('leaves the line there until the state says the layer loaded', () => {
            const { loadErrors, fail } = create();
            fail(first.id);

            retryButtons(loadErrors)[0].click();
            expect(lines(loadErrors)).toHaveLength(1);

            fail();
            expect(lines(loadErrors)).toEqual([]);
        });
    });

    describe('where it knows the layers from', () => {
        it('is the state, and nothing else: a layer that the state says failed is shown', () => {
            const { loadErrors, state } = create();

            state.updateLayerFailed({ layerId: second.id, failed: true });

            expect(lines(loadErrors)).toHaveLength(1);
            expect(lines(loadErrors)[0]).toContain(second.label);
        });

        it('lists the layers in the order they are drawn in', () => {
            const { loadErrors, state } = create();

            state.updateLayerFailed({ layerId: second.id, failed: true });
            state.updateLayerFailed({ layerId: first.id, failed: true });

            expect(lines(loadErrors)[0]).toContain(first.label);
            expect(lines(loadErrors)[1]).toContain(second.label);
        });
    });
});
