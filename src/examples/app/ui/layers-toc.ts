import type { LayerLoadError, LibMap } from '@/components/mapping/map.types';
import { Toc } from '@/widgets/toc';
import type { TocItem, TocVisibleChangeDetail } from '@/widgets/toc';
import { appConfig } from '../config/config';
import { AppState } from '../state';
import type { State } from '../state';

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
 * The layers have to be in the state (`initializeLayers()`) already.
 */
const createLayersToc = (map: LibMap, state: State = AppState): Toc => {
    const toc = new Toc();
    toc.items = appConfig.groups.map((group): TocItem => ({
        id: group.id,
        label: group.label,
        children: group.layers.map((layer) => ({
            id: layer.id,
            label: layer.label,
            visible: state.getLayer(layer.id).visible,
        })),
    }));

    toc.addEventListener('visiblechange', (event) => {
        const { id, visible } = (event as CustomEvent<TocVisibleChangeDetail>)
            .detail;
        state.updateLayerVisibility({ layerId: id, visible });
    });
    toc.addEventListener('orderchange', () =>
        state.updateLayerOrder({ order: toc.order })
    );

    state.on('layerVisibilityChanged', ({ layerId, visible }) =>
        toc.setVisible(layerId, visible)
    );

    map.on('layerLoadErrorsChanged', (payload) => {
        const { errors } = payload as { errors: LayerLoadError[] };
        const failed = new Set(errors.map((error) => error.layerId));
        for (const id of state.getLayerOrder()) {
            toc.setDisabled(id, failed.has(id));
        }
    });

    return toc;
};

export { createLayersToc };
