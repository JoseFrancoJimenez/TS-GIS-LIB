import { Panel } from '@/ui/panel';
import { createInfoText } from './panel-contents';

/**
 * A panel that is not part of a toolbox: it is placed against the map, in the
 * shell's free area, and starts open. Its CSS (`.info-panel`) caps it to the
 * room the map has left, so it stays inside the map whatever the map's size.
 */
const createInfoPanel = (): Panel => {
    const panel = new Panel();
    panel.label = 'Map info';
    panel.content = createInfoText();
    panel.classList.add('info-panel');
    panel.open = true;
    return panel;
};

export { createInfoPanel };
