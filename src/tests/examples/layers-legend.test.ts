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
    legend.connect(state);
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

    it('follows the order the state says the layers are drawn in', () => {
        const { legend, state } = create();
        const reversed = [...state.getLayerOrder()].reverse();

        state.updateLayerOrder({ order: reversed });

        expect(legend.order).toEqual(
            reversed.filter((id) => withLegend.some((layer) => layer.id === id))
        );
    });
});
