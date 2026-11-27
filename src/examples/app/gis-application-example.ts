import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import { GISApplication } from '@/components';
import type { LibMap, Subscription } from '@/components/mapping/map.types';
import { createMapPanels } from './ui/panels/map-panels';
import type { MapPanels } from './ui/panels/map-panels';
import { createClickPopup } from './ui/popup/click-popup';
import { createMapToolbar } from './ui/toolbar/map-toolbar';

/**
 * Example application: shows the clicked coordinates in a draggable popup, and
 * has two toolbars on the right: one whose buttons move the map and one whose
 * buttons open panels (help and the clicks).
 */
class GISApplicationExample extends GISApplication {
    static readonly tagName = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    initialize(map: LibMap): void {
        super.initialize(map);
        // The default OpenLayers zoom control sits in the top-left corner.
        map.shell.addContent(createMapToolbar(map), 'topRight');

        const panels = createMapPanels();
        map.shell.addContent(panels.element, 'topRight');

        this.#showClicks(map, panels);
    }

    /** Shows the clicked coordinates in the popup and in the clicks panel. */
    #showClicks(map: LibMap, panels: MapPanels): void {
        const popup = createClickPopup(map.shell);

        this.#clickSubscription?.remove();
        this.#clickSubscription = map.on('singleclick', (payload) => {
            const { coordinate, originalEvent } = payload as MapBrowserEvent;
            const [lon, lat] = toLonLat(coordinate);
            const { clientX, clientY } = originalEvent as MouseEvent;

            const text = `${lon.toFixed(4)}, ${lat.toFixed(4)}`;

            popup.show(text, clientX, clientY);
            panels.addClick(text);
        });
    }
}

customElements.define(GISApplicationExample.tagName, GISApplicationExample);

export { GISApplicationExample };
