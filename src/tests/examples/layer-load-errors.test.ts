// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LayerLoadError, LibMap } from '@/components/mapping/map.types';
import { appConfig } from '../../examples/app/config/config';
import { State } from '../../examples/app/state';
import { LayerLoadErrors } from '../../examples/app/ui/layer-load-errors';
import { Button } from '@/ui/buttons';

/**
 * A map that only knows what the layer load errors ask of it: the layers that
 * fail now, to be listened to, and to try a layer again. `fail()` is the map
 * telling that the layers that fail are now these.
 */
const createMap = (failing: string[] = []) => {
    const handlers = new Set<(payload: object) => void>();
    const map = {
        retryLayer: vi.fn(),
        getLayerLoadErrors: vi.fn((): LayerLoadError[] =>
            failing.map((layerId) => ({ layerId }))
        ),
        on: vi.fn((_event: string, handler: (payload: object) => void) => {
            handlers.add(handler);
            return { remove: () => handlers.delete(handler) };
        }),
    } as unknown as LibMap;

    return {
        map,
        fail: (...layerIds: string[]): void => {
            const errors = layerIds.map((layerId) => ({ layerId }));
            handlers.forEach((handler) => handler({ errors }));
        },
    };
};

const freshState = (): State => {
    const state = new State();
    state.initializeLayers(appConfig.layers);
    return state;
};

const [first, second] = appConfig.layers;

const create = (failing: string[] = [], state: State = freshState()) => {
    const { map, fail } = createMap(failing);
    const loadErrors = new LayerLoadErrors();
    loadErrors.connect(map, state);
    document.body.append(loadErrors);
    return { loadErrors, fail, map };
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

        it('names a layer that the state does not know by its id', () => {
            const { loadErrors, fail } = create();

            fail('not-in-the-state');

            expect(lines(loadErrors)[0]).toContain('not-in-the-state');
        });

        it('shows the layers that were failing before it was connected', () => {
            const { loadErrors } = create([first.id]);

            expect(pillOf(loadErrors).hidden).toBe(false);
            expect(pillOf(loadErrors).expanded).toBe(true);
            expect(lines(loadErrors)[0]).toContain(first.label);
        });

        it('shows what it was connected to before it was in the page', () => {
            const { map } = createMap([first.id]);
            const loadErrors = new LayerLoadErrors();
            loadErrors.connect(map, freshState());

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

        it('stays as the user left it when nothing is new', () => {
            const { loadErrors, fail } = create();
            fail(first.id);
            pillOf(loadErrors).expanded = false;

            fail(first.id);

            expect(pillOf(loadErrors).expanded).toBe(false);
            expect(statusOf(loadErrors)).toBe('');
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

        it('asks the map to load that layer again, and only that one', () => {
            const { loadErrors, fail, map } = create();
            fail(first.id, second.id);

            retryButtons(loadErrors)[1].click();

            expect(map.retryLayer).toHaveBeenCalledTimes(1);
            expect(map.retryLayer).toHaveBeenCalledWith(second.id);
        });

        it('leaves the line there until the map says the layer loaded', () => {
            const { loadErrors, fail } = create();
            fail(first.id);

            retryButtons(loadErrors)[0].click();
            expect(lines(loadErrors)).toHaveLength(1);

            fail();
            expect(lines(loadErrors)).toEqual([]);
        });
    });

    describe('what the map is asked', () => {
        it('listens to the layers that fail, and asks which ones do now', () => {
            const { map } = create();

            expect(map.on).toHaveBeenCalledWith(
                'layerLoadErrorsChanged',
                expect.any(Function)
            );
            expect(map.getLayerLoadErrors).toHaveBeenCalled();
        });
    });
});
