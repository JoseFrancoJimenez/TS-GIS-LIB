import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import { GISApplication } from '@/components';
import type { LibMap, Subscription } from '@/components/mapping/map.types';
import { createCornerToolboxes } from './ui/corner-toolboxes';
import { createInfoPanel } from './ui/info-panel';
import { createMapToolbar } from './ui/map-toolbar';
import { createMapToolbox } from './ui/map-toolbox';
import { createClicksList } from './ui/panel-contents';
import type { ClicksList } from './ui/panel-contents';
import { createClickPopup } from './ui/popup/click-popup';

/**
 * Example application: shows the clicked coordinates in a popup, and has two
 * bars on the right: a toolbar whose buttons move the map, and a toolbox whose
 * buttons show help, the clicks and a long list in a panel. There are two more
 * toolboxes in the bottom corners, whose panels grow upwards. The map is small on
 * purpose, to see how the panels behave when there is little room. The "Map
 * info" panel is placed against the map and capped to its room.
 */
class GISApplicationExample extends GISApplication {
    static readonly tagName = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    initialize(map: LibMap): void {
        super.initialize(map);

        // The default OpenLayers zoom control sits in the top-left corner.
        map.shell.addContent(createMapToolbar(map), 'topRight');

        // Not in a toolbox: placed against the map, in its free area.
        map.shell.addContent(createInfoPanel());

        const clicks = createClicksList();
        map.shell.addContent(createMapToolbox(clicks), 'topRight');

        const corners = createCornerToolboxes();
        map.shell.addContent(corners.left, 'bottomLeft');
        map.shell.addContent(corners.right, 'bottomRight');

        this.#showClicks(map, clicks);
    }

    /** Shows the clicked coordinates in the popup and in the clicks panel. */
    #showClicks(map: LibMap, clicks: ClicksList): void {
        const popup = createClickPopup(map.shell);

        this.#clickSubscription?.remove();
        this.#clickSubscription = map.on('singleclick', (payload) => {
            const { coordinate, originalEvent } = payload as MapBrowserEvent;
            const [lon, lat] = toLonLat(coordinate);
            const { clientX, clientY } = originalEvent as MouseEvent;

            const text = `${lon.toFixed(4)}, ${lat.toFixed(4)}`;

            popup.show(text, clientX, clientY);
            clicks.addClick(text);
        });
    }
}

customElements.define(GISApplicationExample.tagName, GISApplicationExample);

export { GISApplicationExample };
