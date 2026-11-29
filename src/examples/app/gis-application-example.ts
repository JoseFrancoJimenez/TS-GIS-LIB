import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import './gis-application-example.css';
import { GISApplication } from '@/components';
import type { LibMap, Subscription } from '@/components/mapping/map.types';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import { MapUIShell } from '@/ui/mapShell';
import { createInfoPanel } from './ui/info-panel';
import { connectSearch } from './ui/location-search';
import { createClicksList } from './ui/panel-contents';
import type { ClicksList } from './ui/panel-contents';
import { stackPanels } from './ui/panel-stacking';
import { createClickPopup } from './ui/popup/click-popup';
import { createToolbarWidgets, TOOLBARS } from './ui/toolbars';

/**
 * Example application: shows the clicked coordinates in a popup, and has
 * toolbars made by the `ToolbarBuilder` from `ui/toolbars.ts`: two on the
 * right (buttons that move the map, and buttons that show a search of places,
 * help, the clicks and a long list in a panel) and two in the bottom corners,
 * whose panels grow
 * upwards. The map is small on purpose, to see how the panels behave when there
 * is little room. The "Map info" panel is placed against the map and capped to
 * its room.
 *
 * It has a layout of its own: a title bar over the map, instead of the base
 * application's map alone. The `MapUIShell` is declared in the template, and
 * `mapHost()` says it is where the map goes: the map uses that shell as it is,
 * instead of creating one inside an element.
 */
class GISApplicationExample extends GISApplication {
    static readonly tagName = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    /** The shell of the template is the map's host. */
    mapHost(): HTMLElement {
        return this.elems['map-shell'];
    }

    /** A title bar and, under it, the map shell, which takes the rest. */
    html(): string {
        return `
            <header class="example-header">
                <h1>GIS application example</h1>
            </header>
            <${MapUIShell.tagName} class="example-map" data-elem="map-shell"></${MapUIShell.tagName}>
        `;
    }

    initialize(map: LibMap): void {
        super.initialize(map);

        // Not in a toolbar: placed against the map, in its free area.
        // (The default OpenLayers zoom control sits in the top-left corner.)
        const infoPanel = createInfoPanel();
        map.shell.addContent(infoPanel);

        const clicks = createClicksList();
        const widgets = createToolbarWidgets(map, clicks);
        const toolbars = new ToolbarBuilder(map.shell, widgets).buildMany(
            TOOLBARS
        );
        connectSearch(widgets.search, map, toolbars.panels.toolbox);

        // The panel opened last is in front, whichever corner it is in.
        stackPanels(
            Object.values(toolbars).map(({ toolbox }) => toolbox),
            [infoPanel]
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
