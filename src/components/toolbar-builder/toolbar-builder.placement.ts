import { DEFAULT_ORIENTATION } from './toolbar-builder.constants';
import type { ToolbarConfig, ToolbarWidgets } from './toolbar-builder.types';
import type { MapPosition } from '@/ui/mapShell';
import type { ToolboxAlignment, ToolboxPlacement } from '@/ui/toolbox';

const isOnRight = (position: MapPosition | undefined): boolean =>
    position?.endsWith('Right') ?? false;

const isAtBottom = (position: MapPosition | undefined): boolean =>
    position?.startsWith('bottom') ?? false;

/**
 * The side the panel opens on: the one in the config, or the one away from
 * the side of the map the toolbar is on, so it opens over the map.
 */
const placementOf = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>
): ToolboxPlacement => {
    if (config.panelPlacement) return config.panelPlacement;

    const { position, orientation = DEFAULT_ORIENTATION } = config;
    if (orientation === 'vertical')
        return isOnRight(position) ? 'left' : 'right';
    return isAtBottom(position) ? 'above' : 'below';
};

/**
 * The edge of the toolbar the panel lines up with, the one that keeps it
 * inside the map. A panel beside the toolbar lines up with the bottom edge
 * in a bottom corner, so it grows upwards; one above or below it lines up with
 * the edge nearest to the side of the map.
 */
const alignmentOf = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>
): ToolboxAlignment => {
    const beside = ['left', 'right'].includes(placementOf(config));
    const atEnd = beside
        ? isAtBottom(config.position)
        : isOnRight(config.position);
    return atEnd ? 'end' : 'start';
};

export { placementOf, alignmentOf };
