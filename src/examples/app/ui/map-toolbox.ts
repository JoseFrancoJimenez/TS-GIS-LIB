import { Toolbox } from '@/ui/toolbox';
import type { ClicksList } from './panel-contents';
import { createHelpContent, createLayersList } from './panel-contents';

/**
 * Builds the toolbox: a toolbar whose buttons show help, the clicks and a long
 * list in one panel. Each tool says the size it needs; the clicks and the list
 * can grow, so they have a `maxHeight` and scroll. The panel opens to the left
 * of the toolbar, over the map, because the toolbox sits in a right corner.
 */
const createMapToolbox = (clicks: ClicksList): Toolbox => {
    const toolbox = new Toolbox();
    toolbox.label = 'Panels';
    toolbox.placement = 'left';

    toolbox.addTool({
        id: 'help',
        title: 'Help',
        icon: 'fa-solid fa-circle-info',
        content: createHelpContent(),
    });
    toolbox.addTool({
        id: 'clicks',
        title: 'Clicks',
        icon: 'fa-solid fa-clock-rotate-left',
        content: clicks.element,
        maxHeight: '10rem',
    });
    toolbox.addTool({
        id: 'layers',
        title: 'Layers (long list)',
        icon: 'fa-solid fa-layer-group',
        content: createLayersList(),
        width: '20rem',
        maxHeight: '14rem',
    });

    return toolbox;
};

export { createMapToolbox };
