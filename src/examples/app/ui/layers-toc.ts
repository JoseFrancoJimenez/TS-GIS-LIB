import { followLayerBadges, layerBadges } from './layer-badges';
import { appConfig } from '../config';
import { AppState } from '../state';
import type { LayerFailedParams, LayerParams, State } from '../state';
import { Toc } from '@/widgets/toc';
import type { TocItem, TocVisibleChangeDetail } from '@/widgets/toc';

/**
 * The table of contents of the layers of the app: the groups and the layers of
 * the config, with each layer on or off as the state says. It knows neither the
 * map nor the layers on it: what the user does goes to the state, and the state
 * tells whoever draws the layers (`connectMapLayers()`).
 *
 * - A layer turned on or off goes to the state, and a layer that the state
 *   turns on or off from somewhere else changes its switch.
 * - A layer moved, among the ones of its group, or a group among its siblings,
 *   goes to the state as the order the layers are in now, from the top, which
 *   is the order the map draws them in.
 * - A layer that the state says could not be loaded is disabled, so that the
 *   user is not offered to turn it on or off, and has a mark that says so; it is
 *   enabled when it loads.
 * - A layer that the state filters has a mark (a funnel) that opens its filter.
 *
 * It is a `Toc` that the page connects to the state with `connect()`, once, as
 * it makes it. The layers have to be in the state
 * (`initializeLayers()`) already.
 */
class LayersToc extends Toc {
    static readonly tagName: string = 'layers-toc';

    #state: State = AppState;

    /** Shows the layers of the state and follows what the state says. */
    connect(state: State = AppState): void {
        this.#state = state;
        this.items = this.#layerItems();

        this.addEventListener('visiblechange', this.#onVisibleChange);
        this.addEventListener('orderchange', this.#onOrderChange);
        state.on('layerVisibilityChanged', this.#onLayerVisibilityChanged);
        state.on('layerFailedChanged', this.#onLayerFailedChanged);
        followLayerBadges(this, state);
    }

    /** The groups and the layers of the config, with each layer as the state says it is now. */
    #layerItems(): TocItem[] {
        return appConfig.groups.map((group): TocItem => ({
            id: group.id,
            label: group.label,
            children: group.layers.map((layer) => ({
                id: layer.id,
                label: layer.label,
                visible: this.#state.getLayer(layer.id).visible,
                disabled: this.#state.isLayerFailed(layer.id),
                badges: layerBadges(this.#state, layer.id),
            })),
        }));
    }

    #onVisibleChange = (event: Event): void => {
        const { id, visible } = (event as CustomEvent<TocVisibleChangeDetail>)
            .detail;
        this.#state.updateLayerVisibility({ layerId: id, visible });
    };

    #onOrderChange = (): void => {
        this.#state.updateLayerOrder({ order: this.order });
    };

    #onLayerVisibilityChanged = ({ layerId, visible }: LayerParams): void => {
        this.setVisible(layerId, visible);
    };

    /** A layer that cannot be loaded cannot be turned on or off (its badge says why). */
    #onLayerFailedChanged = ({ layerId, failed }: LayerFailedParams): void => {
        this.setDisabled(layerId, failed);
    };
}

customElements.define(LayersToc.tagName, LayersToc);

export { LayersToc };
