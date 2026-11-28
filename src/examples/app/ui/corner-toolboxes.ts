import { Toolbox } from '@/ui/toolbox';
import { createHelpContent, createLayersList } from './panel-contents';

/**
 * Two vertical toolboxes for the bottom corners. Their panels open beside the
 * toolbar, away from the edge of the map, and line up with the bottom of the
 * toolbar (`alignment = 'end'`), so they grow upwards. The long lists have no
 * `maxHeight`: the room the panel has is what limits it.
 */
const createCornerToolboxes = (): { left: Toolbox; right: Toolbox } => {
    const left = new Toolbox();
    left.label = 'Bottom left tools';
    left.placement = 'right';
    left.alignment = 'end';
    left.addTool({
        id: 'legend',
        title: 'Legend (short)',
        icon: 'fa-solid fa-list',
        content: createHelpContent(),
    });
    left.addTool({
        id: 'long-left',
        title: 'Long list',
        icon: 'fa-solid fa-layer-group',
        content: createLayersList(),
        width: '16rem',
    });

    const right = new Toolbox();
    right.label = 'Bottom right tools';
    right.placement = 'left';
    right.alignment = 'end';
    right.addTool({
        id: 'info',
        title: 'Info (short)',
        icon: 'fa-solid fa-circle-info',
        content: createHelpContent(),
    });
    right.addTool({
        id: 'long-right',
        title: 'Long list',
        icon: 'fa-solid fa-table-list',
        content: createLayersList(),
        width: '20rem',
    });

    return { left, right };
};

export { createCornerToolboxes };
