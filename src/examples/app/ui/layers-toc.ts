import { BADGES } from './layers-toc.constants';
import { appConfig } from '../config';
import { AppState } from '../state';
import type { FilterParams, LayerParams, State } from '../state';
import type { LayerLoadError, LibMap } from '@/components/mapping';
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
 * - A layer that the map cannot load is disabled, so that the user is not
 *   offered to turn it on or off; it is enabled when it loads.
 *
 * It is a `Toc` that the page connects to the map and to the state with
 * `connect()`, once, as it makes it. The layers have to be in the state
 * (`initializeLayers()`) already.
 */
class LayersToc extends Toc {
    static readonly tagName: string = 'layers-toc';

    #state: State = AppState;

    /** Shows the layers of the state and follows what the state and the map say. */
    connect(map: LibMap, state: State = AppState): void {
        this.#state = state;
        this.items = this.#layerItems();

        this.addEventListener('visiblechange', this.#onVisibleChange);
        this.addEventListener('orderchange', this.#onOrderChange);
        state.on('layerVisibilityChanged', this.#onLayerVisibilityChanged);
        state.on('filterChanged', this.#onFilterChanged);
        map.on('layerLoadErrorsChanged', this.#onLayerLoadErrorsChanged);
    }

    /** The groups and the layers of the config, with each layer on as the state says. */
    #layerItems(): TocItem[] {
        return appConfig.groups.map((group): TocItem => ({
            id: group.id,
            label: group.label,
            children: group.layers.map((layer) => ({
                id: layer.id,
                label: layer.label,
                visible: this.#state.getLayer(layer.id).visible,
            })),
        }));
    }

    /** A layer that the state filters is marked, and one that it unfilters is not. */
    #onFilterChanged = ({ layerId, reset }: FilterParams): void => {
        if (reset) this.removeBadge(layerId, BADGES.filtered.id);
        else this.setBadge(layerId, BADGES.filtered);
    };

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

    #onLayerLoadErrorsChanged = (payload: object): void => {
        const { errors } = payload as { errors: LayerLoadError[] };
        const failed = new Set(errors.map((error) => error.layerId));
        for (const id of this.#state.getLayerOrder()) {
            this.setDisabled(id, failed.has(id));
            if (failed.has(id)) this.setBadge(id, BADGES.failed);
            else this.removeBadge(id, BADGES.failed.id);
        }
    };
}

customElements.define(LayersToc.tagName, LayersToc);

export { LayersToc };
