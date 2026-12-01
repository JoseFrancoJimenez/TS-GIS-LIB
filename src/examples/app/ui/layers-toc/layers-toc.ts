import { followLayerBadges, layerBadges } from '../layer-badges';
import { appConfig } from '../../config';
import { AppState } from '../../state';
import type { LayerFailedParams, LayerParams, State } from '../../state';
import type { Subscription } from '@/components';
import { Toc } from '@/widgets/toc';
import type { TocItem, TocVisibleChangeDetail } from '@/widgets/toc';

/**
 * The table of contents of the layers of the app: the groups and the layers of
 * the config, with each layer on or off as the state says. It knows neither the
 * map nor the layers on it: what the user does goes to the state, and the map
 * (`AppMap`) does what the state says.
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
 * It follows the state while it is in the page: it shows what the state says
 * when it is connected, and stops listening when it leaves. The state is the one
 * of the app (`AppState`) unless the page gives another, before the toc is in
 * the page. The layers have to be in it (`initializeLayers()`) already.
 */
class LayersToc extends Toc {
    static readonly tagName: string = 'layers-toc';

    /** The state it shows and tells. Set it before the toc is in the page. */
    state: State = AppState;

    #subscriptions: Subscription[] = [];

    /** Shows the layers of the state and follows what the state says. */
    override connectedCallback(): void {
        super.connectedCallback();
        this.items = this.#layerItems();

        this.addEventListener('visiblechange', this.#onVisibleChange);
        this.addEventListener('orderchange', this.#onOrderChange);
        this.#subscriptions = [
            this.state.on(
                'layerVisibilityChanged',
                this.#onLayerVisibilityChanged
            ),
            this.state.on('layerFailedChanged', this.#onLayerFailedChanged),
            followLayerBadges(this, this.state),
        ];
    }

    /** It has no use for what the state says once it is out of the page. */
    override disconnectedCallback(): void {
        super.disconnectedCallback();
        this.#subscriptions.forEach((subscription) => subscription.remove());
        this.#subscriptions = [];
    }

    /**
     * The groups and the layers of the config, each layer as the state says it
     * is now and in the order the state draws them in: a group goes where its
     * first layer is, so that what the user moved stays moved.
     */
    #layerItems(): TocItem[] {
        const { state } = this;
        const order = state.getLayerOrder();
        const rank = (id: string): number => order.indexOf(id);

        return appConfig.groups
            .map((group) => ({
                ...group,
                layers: [...group.layers].sort(
                    (a, b) => rank(a.id) - rank(b.id)
                ),
            }))
            .sort((a, b) => rank(a.layers[0].id) - rank(b.layers[0].id))
            .map((group): TocItem => ({
                id: group.id,
                label: group.label,
                children: group.layers.map((layer) => ({
                    id: layer.id,
                    label: layer.label,
                    visible: state.getLayer(layer.id).visible,
                    disabled: state.isLayerFailed(layer.id),
                    badges: layerBadges(state, layer.id),
                })),
            }));
    }

    #onVisibleChange = (event: Event): void => {
        const { id, visible } = (event as CustomEvent<TocVisibleChangeDetail>)
            .detail;
        this.state.updateLayerVisibility({ layerId: id, visible });
    };

    #onOrderChange = (): void => {
        this.state.updateLayerOrder({ order: this.order });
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
