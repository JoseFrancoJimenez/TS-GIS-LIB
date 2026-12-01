import { BADGES } from './layer-badges.constants';
import type { BadgeHost } from './layer-badges.types';
import type { State } from '../../state';
import type { Subscription } from '@/components';
import type { Badge } from '@/ui/badges';

/**
 * The badges of a layer as the state says it is now: that it is filtered, and
 * that it could not be loaded. A widget that shows the layers gives them to the
 * layers it draws, and then `followLayerBadges()` keeps them as the state changes.
 */
const layerBadges = (state: State, layerId: string): Badge[] => [
    ...(state.getFilter(layerId) ? [BADGES.filtered] : []),
    ...(state.isLayerFailed(layerId) ? [BADGES.failed] : []),
];

/**
 * Has a widget that shows the layers (the table of contents, the legend) mark
 * them as the state says, from now on: a layer that the state filters has the
 * badge of the filter, and one that could not be loaded has the badge of the
 * failure, until the filter is taken off or the layer loads. The widgets do not
 * know what the badges are for: this is the one place that does. It gives back
 * the subscription, to stop following the state.
 */
const followLayerBadges = (host: BadgeHost, state: State): Subscription => {
    const subscriptions = [
        state.on('filterChanged', ({ layerId, filter }) => {
            if (filter) host.setBadge(layerId, BADGES.filtered);
            else host.removeBadge(layerId, BADGES.filtered.id);
        }),
        state.on('layerFailedChanged', ({ layerId, failed }) => {
            if (failed) host.setBadge(layerId, BADGES.failed);
            else host.removeBadge(layerId, BADGES.failed.id);
        }),
    ];

    return {
        remove: () =>
            subscriptions.forEach((subscription) => subscription.remove()),
    };
};

export { layerBadges, followLayerBadges };
