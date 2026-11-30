import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import './gis-application-example.css';
import { appConfig } from './config/config';
import { connectMapLayers } from './map/map-layers';
import { AppState } from './state';
import { createInfoPanel } from './ui/info-panel';
import { connectSearch } from './ui/location-search';
import { createClicksList } from './ui/panel-contents';
import type { ClicksList } from './ui/panel-contents';
import { stackPanels } from './ui/panel-stacking';
import { createClickPopup } from './ui/popup/click-popup';
import { createToolbarWidgets, TOOLBARS } from './ui/toolbars';
import { GISApplication } from '@/components';
import type { Subscription } from '@/components';
import type { LibMap } from '@/components/mapping';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import { MapUIShell } from '@/ui/mapShell';

/**
 * Example application: shows the clicked coordinates in a popup, and has
 * toolbars made by the `ToolbarBuilder` from `ui/toolbars.ts`: two on the
 * right (buttons that move the map, and buttons that show a search of places,
 * help, the clicks and the layers in a panel) and two in the bottom corners,
 * whose panels grow upwards. The map is small on purpose, to see how the panels
 * behave when there is little room. The "Map info" panel is placed against the
 * map and capped to its room.
 *
 * The layers of the map are in `config/`, a file for each (`config.json` has
 * the groups and the order). They go to the `AppState`, which is what the
 * widgets share: the table of contents of the layers (the "Layers" tool) tells
 * the state what the user does with them, turning one on or off or moving it,
 * and `connectMapLayers()` has the map do what the state says.
 *
 * It has a layout of its own: a title bar over the map, instead of the base
 * application's map alone. The `MapUIShell` is declared in the template, and
 * `mapHost()` says it is where the map goes: the map uses that shell as it is,
 * instead of creating one inside an element.
 */
class GISApplicationExample extends GISApplication {
    static readonly tagName: string = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    /** The shell of the template is the map's host. */
    override mapHost(): HTMLElement {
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

    /** Mounts the map, as the base does, and puts the widgets on it. */
    override initialize(map: LibMap): void {
        super.initialize(map);

        // Not in a toolbar: placed against the map, in its free area.
        // (The default OpenLayers zoom control sits in the top-left corner.)
        const infoPanel = createInfoPanel();
        map.shell.addContent(infoPanel);

        // The layers of the config are in the state, and the map draws them
        // as the state says. This is before the table of contents, which
        // shows what is in the state.
        AppState.initializeLayers(appConfig.layers);
        connectMapLayers(map, AppState);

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
