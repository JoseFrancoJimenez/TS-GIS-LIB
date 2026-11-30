import type BaseLayer from 'ol/layer/Base.js';
import { createLayer } from './layer-factory';
import type { LayerOrderParams, LayerParams, State } from '../state';
import type { LibMap } from '@/components/mapping';

/**
 * Puts the layers of the state on the map, and has the map do what the state
 * says from then on: a layer that is turned on or off is shown or hidden, and a
 * new order is the order they are drawn in (the first one on top). The map
 * watches the layers it is given for failures to load (`layerLoadErrorsChanged`),
 * which whoever shows the layers can follow.
 *
 * It is the only part of the app that knows both the state and the map. The
 * layers are drawn above the base map of the map (which is under all of them)
 * by their `zIndex`, from 1 for the one at the bottom.
 */
const connectMapLayers = (map: LibMap, state: State): void => {
    const layers = new Map<string, BaseLayer>();

    for (const [id, config] of state.getLayers()) {
        const layer = createLayer(config);
        layers.set(id, layer);
        map.addLayer(layer, id, { track: true });
    }

    /** The first one is on top of the others: it has the highest `zIndex`. */
    const stack = (order: readonly string[]): void => {
        order.forEach((id, index) =>
            layers.get(id)?.setZIndex(order.length - index)
        );
    };

    const onLayerOrderChanged = ({ order }: LayerOrderParams): void =>
        stack(order);

    const onLayerVisibilityChanged = ({
        layerId,
        visible,
    }: LayerParams): void => layers.get(layerId)?.setVisible(visible);

    stack(state.getLayerOrder());
    state.on('layerOrderChanged', onLayerOrderChanged);
    state.on('layerVisibilityChanged', onLayerVisibilityChanged);
};

export { connectMapLayers };
