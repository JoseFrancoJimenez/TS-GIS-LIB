import { followLayerBadges, layerBadges } from './layer-badges';
import { AppState } from '../state';
import type { LayerParams, LayerOrderParams, State } from '../state';
import { Legend } from '@/widgets/legend';
import type { LegendLayer } from '@/widgets/legend';

/**
 * The legend of the layers of the app: a card for each layer that has a legend
 * in its config, shown while the layer is on, in the order the layers are drawn
 * in. It knows neither the map nor the other widgets: it follows what the state
 * says.
 *
 * - A layer that the state turns on or off, from the table of contents or from
 *   anywhere else, shows or hides its card.
 * - The order the state says the layers are drawn in is the order of the cards,
 *   from the top.
 * - A layer with no `legend` in its config has no card.
 * - A layer that the state filters, or that could not be loaded, has a badge that
 *   says so, as in the table of contents.
 *
 * It is a `Legend` that the page connects to the state with `connect()`, once,
 * as it makes it. The layers have to be in the state (`initializeLayers()`)
 * already.
 */
class LayersLegend extends Legend {
    static readonly tagName: string = 'layers-legend';

    /** Shows the layers of the state that have a legend and follows the state. */
    connect(state: State = AppState): void {
        this.layers = this.#legendLayers(state);

        state.on('layerVisibilityChanged', this.#onLayerVisibilityChanged);
        state.on('layerOrderChanged', this.#onLayerOrderChanged);
        followLayerBadges(this, state);
    }

    /**
     * The layers of the state that have a legend, in the order they are drawn
     * in, each one as the state says it is: on or off.
     */
    #legendLayers(state: State): LegendLayer[] {
        return [...state.getLayers().values()].flatMap(
            ({ id, label, visible, legend }): LegendLayer[] =>
                legend
                    ? [
                          {
                              id,
                              label,
                              visible,
                              icon: legend.icon,
                              sublabel: legend.subLabel,
                              entries: legend.items,
                              badges: layerBadges(state, id),
                          },
                      ]
                    : []
        );
    }

    #onLayerVisibilityChanged = ({ layerId, visible }: LayerParams): void => {
        this.setVisible(layerId, visible);
    };

    #onLayerOrderChanged = ({ order }: LayerOrderParams): void => {
        this.order = order;
    };
}

customElements.define(LayersLegend.tagName, LayersLegend);

export { LayersLegend };
