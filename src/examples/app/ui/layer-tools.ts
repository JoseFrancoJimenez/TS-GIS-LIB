import { FILTER_TOOL, TOC_TOOL } from './layer-tools.constants';
import { TOC_REQUEST_EVENT } from './layers-filter.constants';
import { BADGES } from './layers-toc.constants';
import type { LayersFilter } from './layers-filter';
import type { LayersToc } from './layers-toc';
import type { Toolbox } from '@/ui/toolbox';
import type { TocBadgeClickDetail } from '@/widgets/toc';

/**
 * Connects the table of contents and the filter, which are two tools of the
 * same toolbox and do not know each other, nor the toolbox they are in: it is
 * this function, the composer, that listens to them.
 *
 * - The funnel of a layer that is filtered (a badge of the toc that can be
 *   pressed) opens the filter, with that layer picked, so that the user sees
 *   what it is filtered by and can change it or remove it.
 * - The button of the notice of the filter, which asks for a layer that is
 *   hidden to be turned on, opens the table of contents.
 */
const connectLayerTools = (
    toc: LayersToc,
    filter: LayersFilter,
    toolbox: Toolbox
): void => {
    const onBadgeClick = (event: Event): void => {
        const { id, badgeId } = (event as CustomEvent<TocBadgeClickDetail>)
            .detail;
        if (badgeId !== BADGES.filtered.id) return;

        filter.showLayer(id);
        toolbox.active = FILTER_TOOL;
    };

    const onTocRequest = (): void => {
        toolbox.active = TOC_TOOL;
    };

    toc.addEventListener('badgeclick', onBadgeClick);
    filter.addEventListener(TOC_REQUEST_EVENT, onTocRequest);
};

export { connectLayerTools };
