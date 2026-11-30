import { createInfoText } from './panel-contents';
import { Panel } from '@/ui/panel';

/**
 * A panel that is not part of a toolbox: it is placed against the map, in the
 * shell's free area, and starts open. Its CSS (`.info-panel`) caps it to the
 * room the map has left, so it stays inside the map whatever the map's size.
 */
const createInfoPanel = (): Panel =>
    new Panel().configure({
        label: 'Map info',
        content: createInfoText(),
        className: 'info-panel',
        open: true,
    });

export { createInfoPanel };
