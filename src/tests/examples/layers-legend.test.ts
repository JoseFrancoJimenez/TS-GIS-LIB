// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { appConfig } from '../../examples/app/config/config';
import { State } from '../../examples/app/state';
import { LayersLegend } from '../../examples/app/ui/layers-legend';

const freshState = (): State => {
    const state = new State();
    state.initializeLayers(appConfig.layers);
    return state;
};

/** A legend connected to the state, as the app makes it. */
const create = (
    state: State = freshState()
): { legend: LayersLegend; state: State } => {
    const legend = new LayersLegend();
    legend.state = state;
    document.body.append(legend);
    return { legend, state };
};

const cards = (legend: LayersLegend): HTMLDetailsElement[] => [
    ...legend.querySelectorAll<HTMLDetailsElement>('details'),
];

/** The layers of the config that have a legend, in the order they are in. */
const withLegend = appConfig.layers.filter((layer) => layer.legend);

/** The ids of the layers the cards are of, from the top. */
const shown = (legend: LayersLegend): string[] =>
    cards(legend)
        .filter((card) => !card.hidden)
        .map(
            (card) =>
                withLegend.find(
                    (layer) =>
                        layer.label ===
                        card.querySelector('summary')?.textContent?.trim()
                )?.id ?? ''
        );

afterEach(() => {
    document.body.innerHTML = '';
});

describe('LayersLegend', () => {
    it('has a card for each layer that has a legend in the config, and none for the others', () => {
        const { legend } = create();

        expect(withLegend.length).toBeGreaterThan(0);
        expect(withLegend.length).toBeLessThan(appConfig.layers.length);
        expect(legend.order).toEqual(withLegend.map((layer) => layer.id));
    });

    it('says what the config says of each layer', () => {
        const { legend } = create();
        const [layer] = withLegend.filter((each) => each.legend?.items?.length);
        const card = cards(legend)[withLegend.indexOf(layer)];

        expect(card.querySelector('summary')?.textContent?.trim()).toBe(
            layer.label
        );
        expect(card.textContent).toContain(layer.legend?.subLabel);
        expect(card.querySelectorAll('li')).toHaveLength(
            layer.legend?.items?.length ?? 0
        );
    });

    it('draws each item of the earthquakes with its own symbol, a circle as on the map', () => {
        const { legend } = create();
        const layer = withLegend.find(({ id }) => id === 'earthquakes');
        const card = cards(legend)[withLegend.indexOf(layer!)];

        expect(card.querySelectorAll('li img')).toHaveLength(
            layer?.legend?.items?.length ?? -1
        );
        expect(card.querySelectorAll('.legend__swatch')).toHaveLength(0);
    });

    it('draws the legend of a layer as the picture that its service gives', () => {
        const { legend } = create();
        const layer = withLegend.find((each) => each.legend?.image);
        const card = cards(legend)[withLegend.indexOf(layer!)];

        expect(layer).toBeDefined();
        expect(
            card.querySelector('img.legend__image')?.getAttribute('src')
        ).toBe(layer?.legend?.image);
    });

    it('shows the layers that are on, as the state says when it connects', () => {
        const state = freshState();
        const [first, ...others] = withLegend;
        state.updateLayerVisibility({ layerId: first.id, visible: false });

        const { legend } = create(state);

        expect(shown(legend)).toEqual(others.map((layer) => layer.id));
    });

    it('hides the card of a layer that the state turns off, and shows it when it turns on', () => {
        const { legend, state } = create();
        const [first] = withLegend;

        state.updateLayerVisibility({ layerId: first.id, visible: false });
        expect(shown(legend)).not.toContain(first.id);

        state.updateLayerVisibility({ layerId: first.id, visible: true });
        expect(shown(legend)).toContain(first.id);
    });

    it('does not mind a layer with no legend turning on or off', () => {
        const { legend, state } = create();
        const [bare] = appConfig.layers.filter((layer) => !layer.legend);

        state.updateLayerVisibility({ layerId: bare.id, visible: false });

        expect(shown(legend)).toEqual(withLegend.map((layer) => layer.id));
    });

    describe('the badges of a layer', () => {
        const [first, second] = withLegend;

        /** The titles of the badges of the card of a layer. */
        const badgesOf = (legend: LayersLegend, label: string): string[] =>
            cards(legend)
                .filter(
                    (card) =>
                        card.querySelector('summary')?.textContent?.trim() ===
                        label
                )
                .flatMap((card) => [
                    ...card.querySelectorAll<HTMLElement>('.badges__badge'),
                ])
                .map((badge) => badge.title);

        it('has none at the start', () => {
            const { legend } = create();

            expect(badgesOf(legend, first.label)).toEqual([]);
        });

        it('says a layer is filtered when the state filters it, and only that one', () => {
            const { legend, state } = create();

            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });

            expect(badgesOf(legend, first.label)).toEqual(['Filtered']);
            expect(badgesOf(legend, second.label)).toEqual([]);
        });

        it('takes the badge off when the state takes the filter off', () => {
            const { legend, state } = create();
            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });

            state.updateFilter({ layerId: first.id, filter: null });

            expect(badgesOf(legend, first.label)).toEqual([]);
        });

        it('says a layer could not be loaded when the state says it', () => {
            const { legend, state } = create();

            state.updateLayerFailed({ layerId: second.id, failed: true });

            expect(badgesOf(legend, second.label)).toEqual(['Could not load']);

            state.updateLayerFailed({ layerId: second.id, failed: false });
            expect(badgesOf(legend, second.label)).toEqual([]);
        });

        it('has the badges of a layer that was filtered and had failed before the legend was made', () => {
            const state = freshState();
            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });
            state.updateLayerFailed({ layerId: first.id, failed: true });

            const { legend } = create(state);

            expect(badgesOf(legend, first.label)).toEqual([
                'Filtered',
                'Could not load',
            ]);
        });

        it('has the badge of the filter and the one of the failure as buttons', () => {
            const { legend, state } = create();
            state.updateFilter({
                layerId: first.id,
                filter: { lower: 1, upper: 5 },
            });
            state.updateLayerFailed({ layerId: first.id, failed: true });

            const [funnel, warning] = legend.querySelectorAll('.badges__badge');
            expect(funnel.localName).toBe('button-component');
            expect(warning.localName).toBe('button-component');
        });
    });
});
