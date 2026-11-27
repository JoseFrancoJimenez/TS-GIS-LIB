import { DEFAULT_ORIENTATION } from './toolbar-builder.constants';
import type {
    PanelAlign,
    PanelPlacement,
    ToolbarConfig,
    ToolbarWidgets,
} from './toolbar-builder.types';
import type { MapPosition } from '@/ui/mapShell';

const isOnRight = (position: MapPosition | undefined): boolean =>
    position?.endsWith('Right') ?? false;

/**
 * The side the panels open on: the one in the config, or the one away from
 * the side of the map the toolbar is on, so they open over the map.
 */
const placementOf = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>
): PanelPlacement => {
    if (config.panelPlacement) return config.panelPlacement;

    const { position, orientation = DEFAULT_ORIENTATION } = config;
    if (orientation === 'vertical')
        return isOnRight(position) ? 'left' : 'right';
    return position?.startsWith('bottom') ? 'above' : 'below';
};

/**
 * The edge a panel above or below the toolbar lines up with: the one nearest
 * to the side of the map, so the panel does not leave it.
 */
const alignOf = <W extends ToolbarWidgets>(
    config: ToolbarConfig<W>
): PanelAlign => (isOnRight(config.position) ? 'end' : 'start');

export { placementOf, alignOf };
