import { DEFAULT_ORIENTATION } from './toolbar-builder.constants';
import type { ToolbarConfig, ToolbarWidgets } from './toolbar-builder.types';
import type { MapPosition } from '@/ui/mapShell';
import type { ToolboxAlignment, ToolboxPlacement } from '@/ui/toolbox';

/**
 * Whether a corner of the map is one of the two on the right.
 *
 * @param corner - The corner, if the config has one.
 */
const isOnRight = (corner: MapPosition | undefined): boolean =>
    corner?.endsWith('Right') ?? false;

/**
 * Whether a corner of the map is one of the two at the bottom.
 *
 * @param corner - The corner, if the config has one.
 */
const isAtBottom = (corner: MapPosition | undefined): boolean =>
    corner?.startsWith('bottom') ?? false;

/**
 * The side the panel opens on: the one in the config, or the one away from
 * the side of the map the toolbar is on, so it opens over the map.
 *
 * @param config - The config of the toolbar.
 * @returns The side: `left`, `right`, `above` or `below`.
 */
const placementOf = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>
): ToolboxPlacement => {
    if (config.panelPlacement) return config.panelPlacement;

    const { corner, orientation = DEFAULT_ORIENTATION } = config;
    if (orientation === 'vertical') return isOnRight(corner) ? 'left' : 'right';
    return isAtBottom(corner) ? 'above' : 'below';
};

/**
 * The edge of the toolbar the panel lines up with, the one that keeps it
 * inside the map. A panel beside the toolbar lines up with the bottom edge
 * in a bottom corner, so it grows upwards; one above or below it lines up with
 * the edge nearest to the side of the map.
 *
 * @param config - The config of the toolbar.
 * @returns `start` or `end`.
 */
const alignmentOf = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>
): ToolboxAlignment => {
    const beside = ['left', 'right'].includes(placementOf(config));
    const atEnd = beside ? isAtBottom(config.corner) : isOnRight(config.corner);
    return atEnd ? 'end' : 'start';
};

export { placementOf, alignmentOf };
