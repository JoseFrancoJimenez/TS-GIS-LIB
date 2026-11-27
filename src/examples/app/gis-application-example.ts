import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import { GISApplication } from '@/components';
import type { LibMap, Subscription } from '@/components/mapping/map.types';
import { createClickPopup } from './ui/popup/click-popup';

/**
 * Example application: shows the clicked coordinates in a draggable popup.
 */
class GISApplicationExample extends GISApplication {
    static readonly tagName = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    initialize(map: LibMap): void {
        super.initialize(map);
        this.#createPopup(map);
    }

    /** Adds the popup to the map and shows the clicked coordinates in it. */
    #createPopup(map: LibMap): void {
        const popup = createClickPopup(map.shell);

        this.#clickSubscription?.remove();
        this.#clickSubscription = map.on('singleclick', (payload) => {
            const { coordinate, originalEvent } = payload as MapBrowserEvent;
            const [lon, lat] = toLonLat(coordinate);
            const { clientX, clientY } = originalEvent as MouseEvent;

            popup.show(
                `${lon.toFixed(4)}, ${lat.toFixed(4)}`,
                clientX,
                clientY
            );
        });
    }
}

customElements.define(GISApplicationExample.tagName, GISApplicationExample);

export { GISApplicationExample };
