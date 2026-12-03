import { followLayerBadges, layerBadges } from '../layer-badges';
import { appConfig } from '../../config';
import { AppState } from '../../state';
import type { LayerFailedParams, LayerParams, State } from '../../state';
import type { Subscription } from '@/components';
import { Toc } from '@/widgets/toc';
import type { TocItem, TocVisibleChangeDetail } from '@/widgets/toc';

/**
 * The table of contents of the layers of the app: the groups and the layers of
 * the config, with each layer on or off as the state says. The user cannot move
 * them: they are in the order the map draws them in. It knows neither the
 * map nor the layers on it: what the user does goes to the state, and the map
 * (`AppMap`) does what the state says.
 *
 * - A layer turned on or off goes to the state, and a layer that the state
 *   turns on or off from somewhere else changes its switch.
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

    /** Wires what the user does in the toc to the state. */
    override afterRender(): void {
        super.afterRender();
        this.addEventListener('visiblechange', this.#onVisibleChange);
    }

    /** Shows the layers of the state, as they are now, and follows what the state says. */
    override connectedCallback(): void {
        super.connectedCallback();
        this.items = this.#layerItems();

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
    disconnectedCallback(): void {
        this.#subscriptions.forEach((subscription) => subscription.remove());
        this.#subscriptions = [];
    }

    /**
     * The groups and the layers of the config, in the order the layers are
     * drawn in, each layer as the state says it is now.
     */
    #layerItems(): TocItem[] {
        const { state } = this;

        return appConfig.groups.map((group): TocItem => ({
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
