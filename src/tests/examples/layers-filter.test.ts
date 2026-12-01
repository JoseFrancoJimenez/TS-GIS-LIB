// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
    LayerConfig,
    TileLayerConfig,
    VectorLayerConfig,
} from '../../examples/app/config/config.types';
import { AppState, State } from '../../examples/app/state';
import type { FilterParams, LayerParams } from '../../examples/app/state';
import { LayersFilter } from '../../examples/app/ui/layers-filter';
import type { Button } from '@/ui/buttons';

const tiles = (id: string): TileLayerConfig => ({
    type: 'tile',
    id,
    label: id.toUpperCase(),
    source: { type: 'xyz', url: `https://example.com/${id}/{z}/{x}/{y}` },
});

const points = (
    id: string,
    variable: Partial<VectorLayerConfig['variable']> = {},
    extra: Partial<VectorLayerConfig> = {}
): VectorLayerConfig => ({
    type: 'vector',
    id,
    label: id.toUpperCase(),
    source: { type: 'geojson', url: `https://example.com/${id}.json` },
    variable: {
        id: 'value',
        label: 'Value',
        unit: 'u',
        min: 0,
        max: 100,
        colors: ['#000000', '#ffffff'],
        ...variable,
    },
    ...extra,
});

const stations = points('stations', {
    id: 'temp',
    unit: '°C',
    min: -40,
    max: 40,
});
const quakes = points('quakes', {
    id: 'mag',
    unit: 'M',
    min: 1,
    max: 7,
    step: 0.1,
});

/** A layer that the table of contents has off at the start: there is nothing to filter. */
const buried = points(
    'buried',
    { id: 'depth', unit: 'm', min: 0, max: 10 },
    { visible: false }
);

const createState = (layers: LayerConfig[]): State => {
    const state = new State();
    state.initializeLayers(layers);
    return state;
};

/** A filter on a state, with what the state is told: the filters and the layers turned on or off. */
const create = (layers: LayerConfig[] = [tiles('base'), stations, quakes]) => {
    const state = createState(layers);
    const told: FilterParams[] = [];
    const shown: LayerParams[] = [];
    state.on('filterChanged', (params) => told.push(params));
    state.on('layerVisibilityChanged', (params) => shown.push(params));

    const filter = new LayersFilter();
    filter.state = state;
    document.body.append(filter);

    return { filter, state, told, shown };
};

/** The user picks a layer in the select. */
const pick = (filter: LayersFilter, layer: VectorLayerConfig): void => {
    // What the select tells is one of its items, which the state gave it.
    const item = filter.elems.select.items.find(({ id }) => id === layer.id);
    filter.elems.select.dispatchEvent(
        new CustomEvent('valuechange', {
            detail: { value: item },
            bubbles: true,
        })
    );
};

/** The user sets the slider and presses Apply. */
const applyRange = (
    filter: LayersFilter,
    lower: number,
    upper: number
): void => {
    filter.elems.slider.lowerValue = lower;
    filter.elems.slider.upperValue = upper;
    filter.elems.apply.click();
};

/** The lines of the list of the layers that are filtered. */
const activeLines = (filter: LayersFilter): string[] =>
    [...filter.elems.list.querySelectorAll('.layers-filter__active-text')].map(
        (line) => line.textContent ?? ''
    );

/** The buttons that remove a filter, one for each line of the list. */
const removeButtons = (filter: LayersFilter): Button[] => [
    ...filter.elems.list.querySelectorAll<Button>('.button-component'),
];

afterEach(() => {
    document.body.replaceChildren();
});

describe('LayersFilter', () => {
    describe('at the start', () => {
        it('lists the layers of points of the state, and not the other layers', () => {
            const { filter } = create();

            expect(filter.elems.select.items.map(({ id }) => id)).toEqual([
                'stations',
                'quakes',
            ]);
        });

        it('has no layer picked: the field says so', () => {
            const { filter } = create();
            const { select } = filter.elems;

            expect(select.value).toBeUndefined();
            expect(select.getAttribute('placeholder')).toBe('Choose a layer');
            expect(select.getAttribute('label')).toBe(
                'Choose a layer to filter'
            );
        });

        it('has no slider, no buttons, no notice and no list of filters', () => {
            const { filter } = create();
            const { controls, notice, active } = filter.elems;

            expect(controls.hidden).toBe(true);
            expect(notice.hidden).toBe(true);
            expect(active.hidden).toBe(true);
        });

        it('tells the state nothing', () => {
            const { told, shown } = create();

            expect(told).toEqual([]);
            expect(shown).toEqual([]);
        });

        it('has the controls on', () => {
            const { filter } = create();

            expect(filter.elems.controls.disabled).toBe(false);
        });

        it('names its layers by their label', () => {
            const { filter } = create();

            expect(filter.elems.select.itemLabel(quakes)).toBe('QUAKES');
        });

        it('shows what it is connected to before it was in the page', () => {
            const state = createState([stations]);
            const filter = new LayersFilter();
            filter.state = state;

            document.body.append(filter);

            expect(filter.elems.select.items.map(({ id }) => id)).toEqual([
                'stations',
            ]);
        });

        it('has nothing to pick when there is no layer of points', () => {
            const { filter } = create([tiles('base')]);

            expect(filter.elems.select.items).toEqual([]);
            expect(filter.elems.controls.hidden).toBe(true);
        });

        it('uses the state of the app when it is not given another', () => {
            AppState.initializeLayers([quakes]);
            const filter = new LayersFilter();
            document.body.append(filter);

            expect(filter.elems.select.items.map(({ id }) => id)).toEqual([
                'quakes',
            ]);
            AppState.initializeLayers([]);
        });
    });

    describe('when the user picks a layer', () => {
        it('shows the slider and the buttons', () => {
            const { filter } = create();

            pick(filter, stations);

            expect(filter.elems.controls.hidden).toBe(false);
            expect(filter.elems.select.value?.id).toBe('stations');
        });

        it('sets the slider to the whole range of the number of the layer, with its step', () => {
            const { filter } = create();

            pick(filter, quakes);

            const { slider } = filter.elems;
            expect([slider.min, slider.max, slider.step]).toEqual([1, 7, 0.1]);
            expect([slider.lowerValue, slider.upperValue]).toEqual([1, 7]);
        });

        it('names the numbers of the slider with what the layer is measured in', () => {
            const { filter } = create();

            pick(filter, stations);

            expect(filter.elems.slider.lowerLabel).toBe('Minimum value (°C)');
            expect(filter.elems.slider.upperLabel).toBe('Maximum value (°C)');
        });

        it('puts the colours of the layer on the track of the slider', () => {
            const { filter } = create();

            pick(filter, stations);

            expect(filter.elems.slider.gradient).toBe(
                'linear-gradient(90deg, #000000 0%, #ffffff 100%)'
            );
        });

        it('does not turn the layer on or off: the table of contents is what does', () => {
            const { filter, state, shown } = create([stations, buried]);

            pick(filter, buried);
            pick(filter, stations);

            expect(shown).toEqual([]);
            expect(state.getLayer('buried').visible).toBe(false);
            expect(state.getLayer('stations').visible).toBe(true);
        });

        it('does not filter anything: that is what Apply is for', () => {
            const { filter, told } = create();

            pick(filter, stations);

            expect(told).toEqual([]);
        });
    });

    describe('a layer that is hidden', () => {
        it('can be picked, and the notice asks for it to be turned on in the table of contents', () => {
            const { filter } = create([stations, buried]);

            pick(filter, buried);

            const { notice, select } = filter.elems;
            expect(select.value?.id).toBe('buried');
            expect(notice.hidden).toBe(false);
            expect(notice.textContent).toContain('table of contents');
        });

        it('has the slider and the buttons off', () => {
            const { filter } = create([stations, buried]);

            pick(filter, buried);

            expect(filter.elems.controls.hidden).toBe(false);
            expect(filter.elems.controls.disabled).toBe(true);
            expect(filter.elems.apply.elems.control.matches(':disabled')).toBe(
                true
            );
            expect(
                filter.elems.slider.elems.lowerRange.matches(':disabled')
            ).toBe(true);
        });

        it('has them on again when the layer is turned on', () => {
            const { filter, state } = create([stations, buried]);
            pick(filter, buried);

            state.updateLayerVisibility({ layerId: 'buried', visible: true });

            expect(filter.elems.controls.disabled).toBe(false);
            expect(filter.elems.notice.hidden).toBe(true);
        });

        it('has them off again when the layer is turned off', () => {
            const { filter, state } = create();
            pick(filter, stations);

            state.updateLayerVisibility({
                layerId: 'stations',
                visible: false,
            });

            expect(filter.elems.controls.disabled).toBe(true);
            expect(filter.elems.notice.hidden).toBe(false);
        });

        it('ignores the other layers that are turned on or off', () => {
            const { filter, state } = create([stations, quakes, buried]);
            pick(filter, buried);

            state.updateLayerVisibility({ layerId: 'quakes', visible: false });
            state.updateLayerVisibility({ layerId: 'stations', visible: true });

            expect(filter.elems.controls.disabled).toBe(true);
            expect(filter.elems.notice.hidden).toBe(false);
        });

        it('has the controls on when the user picks a layer that is visible instead', () => {
            const { filter } = create([stations, buried]);
            pick(filter, buried);

            pick(filter, stations);

            expect(filter.elems.controls.disabled).toBe(false);
            expect(filter.elems.notice.hidden).toBe(true);
        });

        it('keeps the filters that were applied, which can be removed from the list', () => {
            const { filter, state, told } = create([stations]);
            pick(filter, stations);
            applyRange(filter, 0, 30);

            state.updateLayerVisibility({
                layerId: 'stations',
                visible: false,
            });

            expect(activeLines(filter)).toEqual(['STATIONS: 0 to 30 °C']);
            removeButtons(filter)[0].click();
            expect(told.at(-1)).toEqual({ layerId: 'stations', filter: null });
            expect(activeLines(filter)).toEqual([]);
        });

        it('does not follow the table of contents before it is in the page', () => {
            const state = createState([stations]);
            const filter = new LayersFilter();
            filter.state = state;

            expect(() =>
                state.updateLayerVisibility({
                    layerId: 'stations',
                    visible: false,
                })
            ).not.toThrow();
        });
    });

    describe('the button of the notice', () => {
        it('has a name, and asks the page to see the table of contents', () => {
            const { filter } = create([stations, buried]);
            pick(filter, buried);
            const heard = vi.fn();
            document.body.addEventListener('tocrequest', heard);

            expect(filter.elems.openToc.title).toBe(
                'Open the table of contents'
            );
            filter.elems.openToc.click();

            expect(heard).toHaveBeenCalledTimes(1);
        });

        it('is in the notice, which is hidden with it', () => {
            const { filter } = create([stations, buried]);

            expect(filter.elems.notice.contains(filter.elems.openToc)).toBe(
                true
            );
            expect(filter.elems.notice.hidden).toBe(true);
        });

        it('does not change the layer, nor tell the state anything', () => {
            const { filter, told, shown } = create([stations, buried]);
            pick(filter, buried);

            filter.elems.openToc.click();

            expect(filter.elems.select.value?.id).toBe('buried');
            expect(told).toEqual([]);
            expect(shown).toEqual([]);
        });
    });

    describe('showLayer', () => {
        it('picks the layer, as the user does, and tells the state nothing', () => {
            const { filter, told, shown } = create();

            filter.showLayer('quakes');

            const { select, slider } = filter.elems;
            expect(select.value?.id).toBe('quakes');
            expect([slider.min, slider.max]).toEqual([1, 7]);
            expect(filter.elems.controls.hidden).toBe(false);
            expect(told).toEqual([]);
            expect(shown).toEqual([]);
        });

        it('shows the range the layer is filtered by', () => {
            const { filter } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);
            pick(filter, quakes);

            filter.showLayer('stations');

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([0, 30]);
        });

        it('ignores a layer that is not one of points, or that is not there', () => {
            const { filter } = create();

            filter.showLayer('base');
            filter.showLayer('nothing');

            expect(filter.elems.select.value).toBeUndefined();
            expect(filter.elems.controls.hidden).toBe(true);
        });

        it('works before the filter is in the page', () => {
            const state = createState([stations, quakes]);
            const filter = new LayersFilter();
            filter.state = state;
            filter.showLayer('quakes');

            document.body.append(filter);

            expect(filter.elems.select.value?.id).toBe('quakes');
        });
    });

    describe('Apply', () => {
        it('tells the state to filter the layer by the range of the slider', () => {
            const { filter, state, told } = create();
            pick(filter, stations);

            applyRange(filter, -10, 5);

            expect(told).toEqual([
                { layerId: 'stations', filter: { lower: -10, upper: 5 } },
            ]);
            expect(state.getFilter('stations')).toEqual({
                lower: -10,
                upper: 5,
            });
        });

        it('filters by the whole range if the slider was not moved', () => {
            const { filter, state } = create();
            pick(filter, stations);

            filter.elems.apply.click();

            expect(state.getFilter('stations')).toEqual({
                lower: -40,
                upper: 40,
            });
        });

        it('keeps the range it had when it was pressed, not the one the slider has later', () => {
            const { filter, state } = create();
            pick(filter, stations);
            applyRange(filter, 0, 40);

            filter.elems.slider.lowerValue = 30;

            expect(state.getFilter('stations')).toEqual({
                lower: 0,
                upper: 40,
            });
        });

        it('tells the state nothing when the range is the one the layer has', () => {
            const { filter, told } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            filter.elems.apply.click();

            expect(told).toHaveLength(1);
        });

        it('does nothing without a layer picked', () => {
            const { filter, told } = create();

            filter.elems.apply.click();

            expect(told).toEqual([]);
        });
    });

    describe('what the state knows of the filters', () => {
        it('is what the filter lists and shows when it is made: the filters that were applied before', () => {
            const state = createState([tiles('base'), stations, quakes]);
            state.updateFilter({
                layerId: 'quakes',
                filter: { lower: 3, upper: 7 },
            });

            const filter = new LayersFilter();
            filter.state = state;
            document.body.append(filter);

            expect(activeLines(filter)).toEqual(['QUAKES: 3 to 7 M']);
            expect(filter.elems.active.hidden).toBe(false);
            pick(filter, quakes);
            expect([
                filter.elems.slider.lowerValue,
                filter.elems.slider.upperValue,
            ]).toEqual([3, 7]);
        });

        it('lists a layer that something else filters', () => {
            const { filter, state } = create();

            state.updateFilter({
                layerId: 'stations',
                filter: { lower: 0, upper: 20 },
            });

            expect(activeLines(filter)).toEqual(['STATIONS: 0 to 20 °C']);
        });

        it('shows on the slider the filter that something else gives the layer that is picked', () => {
            const { filter, state } = create();
            pick(filter, stations);

            state.updateFilter({
                layerId: 'stations',
                filter: { lower: 3, upper: 9 },
            });

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([3, 9]);
        });

        it('has the whole range back when something else takes the filter off the layer that is picked', () => {
            const { filter, state } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            state.updateFilter({ layerId: 'stations', filter: null });

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([-40, 40]);
            expect(activeLines(filter)).toEqual([]);
        });

        it('leaves the slider of the layer that is picked when it is another layer that is filtered', () => {
            const { filter, state } = create();
            pick(filter, stations);
            filter.elems.slider.lowerValue = 10;

            state.updateFilter({
                layerId: 'quakes',
                filter: { lower: 3, upper: 7 },
            });

            expect(filter.elems.slider.lowerValue).toBe(10);
        });

        it('does not change anything before it is in the page', () => {
            const state = createState([stations, quakes]);
            const filter = new LayersFilter();
            filter.state = state;

            expect(() =>
                state.updateFilter({
                    layerId: 'stations',
                    filter: { lower: 0, upper: 1 },
                })
            ).not.toThrow();
        });
    });

    describe('the layers that are filtered', () => {
        it('are listed with the range, after Apply', () => {
            const { filter } = create();
            pick(filter, stations);

            applyRange(filter, -10, 5);

            expect(filter.elems.active.hidden).toBe(false);
            expect(activeLines(filter)).toEqual(['STATIONS: -10 to 5 °C']);
        });

        it('have one line each, in the order they were filtered', () => {
            const { filter } = create();
            pick(filter, quakes);
            applyRange(filter, 3, 7);
            pick(filter, stations);
            applyRange(filter, 0, 30);

            expect(activeLines(filter)).toEqual([
                'QUAKES: 3 to 7 M',
                'STATIONS: 0 to 30 °C',
            ]);
        });

        it('have the same line when the layer is filtered again, with the new range', () => {
            const { filter } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            applyRange(filter, 10, 20);

            expect(activeLines(filter)).toEqual(['STATIONS: 10 to 20 °C']);
        });

        it('are not listed before a layer is filtered', () => {
            const { filter } = create();
            pick(filter, stations);

            expect(filter.elems.active.hidden).toBe(true);
            expect(activeLines(filter)).toEqual([]);
        });
    });

    describe('when the user picks another layer', () => {
        it('leaves the filter of the one that was picked as it is', () => {
            const { filter, told } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            pick(filter, quakes);

            expect(told).toHaveLength(1);
            expect(told[0].layerId).toBe('stations');
            expect(told.some(({ filter }) => filter === null)).toBe(false);
            expect(activeLines(filter)).toEqual(['STATIONS: 0 to 30 °C']);
        });

        it('sets the slider to the whole range of the new layer', () => {
            const { filter } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            pick(filter, quakes);

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([1, 7]);
            expect(slider.lowerLabel).toBe('Minimum value (M)');
        });

        it('shows again the range a layer is filtered by when the user comes back to it', () => {
            const { filter } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);
            pick(filter, quakes);

            pick(filter, stations);

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([0, 30]);
        });

        it('does not keep what was on the slider and was not applied', () => {
            const { filter } = create();
            pick(filter, stations);
            filter.elems.slider.lowerValue = 10;
            pick(filter, quakes);

            pick(filter, stations);

            expect(filter.elems.slider.lowerValue).toBe(-40);
        });

        it('applies to the new layer from then on', () => {
            const { filter, told } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);
            pick(filter, quakes);

            filter.elems.apply.click();

            expect(told.at(-1)?.layerId).toBe('quakes');
        });
    });

    describe('Reset', () => {
        it('removes the filter of the layer that is picked', () => {
            const { filter, told } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            filter.elems.reset.click();

            expect(told.at(-1)).toEqual({ layerId: 'stations', filter: null });
            expect(activeLines(filter)).toEqual([]);
            expect(filter.elems.active.hidden).toBe(true);
        });

        it('puts the slider at the whole range', () => {
            const { filter } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            filter.elems.reset.click();

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([-40, 40]);
        });

        it('leaves the filters of the other layers', () => {
            const { filter, told } = create();
            pick(filter, quakes);
            applyRange(filter, 3, 7);
            pick(filter, stations);
            applyRange(filter, 0, 30);

            filter.elems.reset.click();

            expect(told.at(-1)).toEqual({ layerId: 'stations', filter: null });
            expect(activeLines(filter)).toEqual(['QUAKES: 3 to 7 M']);
        });

        it('does nothing without a layer picked', () => {
            const { filter, told } = create();

            filter.elems.reset.click();

            expect(told).toEqual([]);
        });
    });

    describe('the button of a filter in the list', () => {
        it('has a button for each line, named for its layer', () => {
            const { filter } = create();
            pick(filter, quakes);
            applyRange(filter, 3, 7);
            pick(filter, stations);
            applyRange(filter, 0, 30);

            const buttons = removeButtons(filter);

            expect(buttons).toHaveLength(2);
            expect(buttons[0].title).toBe('Remove the filter of QUAKES');
            expect(buttons[1].title).toBe('Remove the filter of STATIONS');
        });

        it('removes the filter of that layer, and only that one', () => {
            const { filter, told } = create();
            pick(filter, quakes);
            applyRange(filter, 3, 7);
            pick(filter, stations);
            applyRange(filter, 0, 30);

            removeButtons(filter)[0].click();

            expect(told.at(-1)).toEqual({ layerId: 'quakes', filter: null });
            expect(activeLines(filter)).toEqual(['STATIONS: 0 to 30 °C']);
        });

        it('leaves the slider alone when the layer is not the one that is picked', () => {
            const { filter } = create();
            pick(filter, quakes);
            applyRange(filter, 3, 7);
            pick(filter, stations);
            applyRange(filter, 0, 30);

            removeButtons(filter)[0].click();

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([0, 30]);
        });

        it('puts the slider at the whole range when the layer is the one that is picked', () => {
            const { filter } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            removeButtons(filter)[0].click();

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([-40, 40]);
        });

        it('hides the list when the last filter goes', () => {
            const { filter } = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            removeButtons(filter)[0].click();

            expect(filter.elems.active.hidden).toBe(true);
        });

        it('brings the whole range back to a layer that is picked again after its filter was removed', () => {
            const { filter } = create();
            pick(filter, quakes);
            applyRange(filter, 3, 7);
            pick(filter, stations);
            removeButtons(filter)[0].click();

            pick(filter, quakes);

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([1, 7]);
        });
    });

    it('names its parts for assistive technology', () => {
        const { filter } = create();

        expect(filter.querySelector('summary')?.textContent).toBe('Details');
        expect(filter.querySelectorAll('details li')).toHaveLength(5);
        expect(
            filter.elems.notice.querySelector('p')?.getAttribute('role')
        ).toBe('status');
        expect(filter.elems.active.querySelector('h3')?.textContent).toBe(
            'Active filters'
        );
    });
});
