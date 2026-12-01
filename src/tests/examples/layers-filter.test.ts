// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import type {
    LayerConfig,
    TileLayerConfig,
    VectorLayerConfig,
} from '../../examples/app/config/config.types';
import { AppState, State } from '../../examples/app/state';
import type { FilterParams } from '../../examples/app/state';
import { LayersFilter } from '../../examples/app/ui/layers-filter';

const tiles = (id: string): TileLayerConfig => ({
    type: 'tile',
    id,
    label: id.toUpperCase(),
    source: { type: 'xyz', url: `https://example.com/${id}/{z}/{x}/{y}` },
});

const points = (
    id: string,
    variable: Partial<VectorLayerConfig['variable']> = {}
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

const createState = (layers: LayerConfig[]): State => {
    const state = new State();
    state.initializeLayers(layers);
    return state;
};

/** A filter on a state, with what the state is told: the `filterChanged` events. */
const create = (layers: LayerConfig[] = [tiles('base'), stations, quakes]) => {
    const state = createState(layers);
    const told: FilterParams[] = [];
    state.on('filterChanged', (params) => told.push(params));

    const filter = new LayersFilter();
    filter.connect(state);
    document.body.append(filter);

    return { filter, state, told };
};

/** The features of the map, as the filter sees them: it only reads a number. */
const feature = (properties: Record<string, unknown>): object => ({
    get: (name: string) => properties[name],
});

const click = (button: HTMLElement): void => button.click();

/** The user picks a layer in the select. */
const pick = (filter: LayersFilter, layer: VectorLayerConfig): void => {
    filter.elems.select.dispatchEvent(
        new CustomEvent('valuechange', {
            detail: { value: layer },
            bubbles: true,
        })
    );
};

afterEach(() => {
    document.body.replaceChildren();
});

describe('LayersFilter', () => {
    describe('what it offers', () => {
        it('lists the layers of points of the state, and not the other layers', () => {
            const { filter } = create();

            expect(filter.elems.select.items.map(({ id }) => id)).toEqual([
                'stations',
                'quakes',
            ]);
        });

        it('starts with the first of them: the select shows it and the slider has its range', () => {
            const { filter } = create();
            const { select, slider } = filter.elems;

            expect(select.value?.id).toBe('stations');
            expect([slider.min, slider.max, slider.step]).toEqual([-40, 40, 1]);
            expect([slider.lowerValue, slider.upperValue]).toEqual([-40, 40]);
        });

        it('names the numbers of the slider with what the layer is measured in', () => {
            const { filter } = create();
            const { slider } = filter.elems;

            expect(slider.lowerLabel).toBe('Minimum value (°C)');
            expect(slider.upperLabel).toBe('Maximum value (°C)');
        });

        it('puts the colours of the layer on the track of the slider', () => {
            const { filter } = create();

            expect(filter.elems.slider.gradient).toBe(
                'linear-gradient(90deg, #000000 0%, #ffffff 100%)'
            );
        });

        it('names its layers by their label', () => {
            const { filter } = create();

            expect(filter.elems.select.itemLabel(quakes)).toBe('QUAKES');
        });

        it('shows what it is connected to before it was in the page', () => {
            const state = createState([stations]);
            const filter = new LayersFilter();
            filter.connect(state);

            document.body.append(filter);

            expect(filter.elems.select.items.map(({ id }) => id)).toEqual([
                'stations',
            ]);
            expect(filter.elems.slider.max).toBe(40);
        });

        it('has the buttons off when there is no layer of points', () => {
            const { filter } = create([tiles('base')]);
            const { select, apply, reset } = filter.elems;

            expect(select.items).toEqual([]);
            expect(select.value).toBeUndefined();
            expect(apply.disabled).toBe(true);
            expect(reset.disabled).toBe(true);
        });

        it('has the buttons on when there is one', () => {
            const { filter } = create();

            expect(filter.elems.apply.disabled).toBe(false);
            expect(filter.elems.reset.disabled).toBe(false);
        });
    });

    describe('Apply', () => {
        it('tells the state to filter the layer by the number of its points', () => {
            const { filter, told } = create();

            click(filter.elems.apply);

            expect(told).toHaveLength(1);
            expect(told[0].layerId).toBe('stations');
            expect(told[0].reset).toBeUndefined();
            expect(told[0].filterFn).toBeTypeOf('function');
        });

        it('keeps the points with a number inside the range of the slider, limits included', () => {
            const { filter, told } = create();
            filter.elems.slider.lowerValue = -10;
            filter.elems.slider.upperValue = 5;

            click(filter.elems.apply);
            const keep = told[0].filterFn!;

            expect(keep(feature({ temp: -10 }))).toBe(true);
            expect(keep(feature({ temp: 0 }))).toBe(true);
            expect(keep(feature({ temp: 5 }))).toBe(true);
            expect(keep(feature({ temp: -10.5 }))).toBe(false);
            expect(keep(feature({ temp: 5.5 }))).toBe(false);
        });

        it('hides the points that have no number, or one that is not', () => {
            const { filter, told } = create();

            click(filter.elems.apply);
            const keep = told[0].filterFn!;

            expect(keep(feature({}))).toBe(false);
            expect(keep(feature({ temp: null }))).toBe(false);
            expect(keep(feature({ temp: '12' }))).toBe(false);
        });

        it('reads the number the layer is drawn by, not another', () => {
            const { filter, told } = create();

            click(filter.elems.apply);

            expect(told[0].filterFn!(feature({ mag: 3 }))).toBe(false);
            expect(told[0].filterFn!(feature({ temp: 3 }))).toBe(true);
        });

        it('keeps the range it had when it was pressed, not the one the slider has later', () => {
            const { filter, told } = create();
            filter.elems.slider.lowerValue = 0;
            click(filter.elems.apply);

            filter.elems.slider.lowerValue = 30;

            expect(told[0].filterFn!(feature({ temp: 10 }))).toBe(true);
        });
    });

    describe('Reset', () => {
        it('puts the slider at the whole range', () => {
            const { filter } = create();
            filter.elems.slider.lowerValue = -5;
            filter.elems.slider.upperValue = 12;

            click(filter.elems.reset);

            const { slider } = filter.elems;
            expect([slider.lowerValue, slider.upperValue]).toEqual([-40, 40]);
        });

        it('tells the state to show all the points of the layer again', () => {
            const { filter, told } = create();

            click(filter.elems.reset);

            expect(told).toEqual([{ layerId: 'stations', reset: true }]);
        });

        it('does nothing without a layer', () => {
            const { filter, told } = create([tiles('base')]);

            filter.elems.reset.disabled = false;
            click(filter.elems.reset);

            expect(told).toEqual([]);
        });
    });

    describe('when the user picks another layer', () => {
        it('shows all the points of the layer that was picked, and filters the new one', () => {
            const { filter, told } = create();

            pick(filter, quakes);

            expect(told).toHaveLength(2);
            expect(told[0]).toEqual({ layerId: 'stations', reset: true });
            expect(told[1].layerId).toBe('quakes');
            expect(told[1].filterFn).toBeTypeOf('function');
        });

        it('sets the slider to the range, the step and the texts of the new layer', () => {
            const { filter } = create();

            pick(filter, quakes);

            const { slider } = filter.elems;
            expect([slider.min, slider.max, slider.step]).toEqual([1, 7, 0.1]);
            expect([slider.lowerValue, slider.upperValue]).toEqual([1, 7]);
            expect(slider.lowerLabel).toBe('Minimum value (M)');
        });

        it('filters the new layer by the whole range: it keeps all the points that have a number', () => {
            const { filter, told } = create();
            filter.elems.slider.lowerValue = 0;

            pick(filter, quakes);
            const keep = told[1].filterFn!;

            expect(keep(feature({ mag: 1 }))).toBe(true);
            expect(keep(feature({ mag: 7 }))).toBe(true);
            expect(keep(feature({ mag: null }))).toBe(false);
        });

        it('applies to the new layer from then on', () => {
            const { filter, told } = create();
            pick(filter, quakes);

            click(filter.elems.apply);

            expect(told.at(-1)?.layerId).toBe('quakes');
        });

        it('resets the new layer when Reset is pressed after that', () => {
            const { filter, told } = create();
            pick(filter, quakes);

            click(filter.elems.reset);

            expect(told.at(-1)).toEqual({ layerId: 'quakes', reset: true });
        });
    });

    it('does not tell the state anything until the user does something', () => {
        const { told } = create();

        expect(told).toEqual([]);
    });

    it('names its parts for assistive technology', () => {
        const { filter } = create();

        expect(filter.elems.select.getAttribute('label')).toBe(
            'Choose a layer to filter'
        );
        expect(filter.querySelector('summary')?.textContent).toBe('Details');
        expect(filter.querySelectorAll('details li')).toHaveLength(4);
    });

    it('uses the state of the app when it is not given another', () => {
        AppState.initializeLayers([quakes]);
        const filter = new LayersFilter();
        filter.connect();
        document.body.append(filter);

        expect(filter.elems.select.items.map(({ id }) => id)).toEqual([
            'quakes',
        ]);
        AppState.initializeLayers([]);
    });
});
