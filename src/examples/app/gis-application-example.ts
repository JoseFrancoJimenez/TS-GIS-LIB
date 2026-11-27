import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import { GISApplication } from '@/components';
import type { LibMap, Subscription } from '@/components/mapping/map.types';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import { createMapButtons } from './ui/map-buttons';
import { createClicksList, createHelpContent } from './ui/panel-contents';
import type { ClicksList } from './ui/panel-contents';
import { createClickPopup } from './ui/popup/click-popup';
import { createToolbarConfigs } from './ui/toolbars';
import type { ExampleWidgets } from './ui/toolbars';

/**
 * Example application: shows the clicked coordinates in a popup, and has two
 * toolbars on the right, made by a `ToolbarBuilder` from a config: one whose
 * buttons move the map and one whose buttons open panels (help and the clicks).
 */
class GISApplicationExample extends GISApplication {
    static readonly tagName = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    initialize(map: LibMap): void {
        super.initialize(map);

        const clicks = createClicksList();
        const widgets: ExampleWidgets = {
            ...createMapButtons(map),
            help: createHelpContent(),
            clicks: clicks.element,
        };
        new ToolbarBuilder(map.shell, widgets).buildMany(
            createToolbarConfigs()
        );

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
