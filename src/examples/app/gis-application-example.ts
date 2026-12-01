import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import './gis-application-example.css';
import { appConfig } from './config';
import { connectMapLayers } from './map';
import { AppState } from './state';
import {
    ClickHistory,
    connectSearch,
    createInfoText,
    createToolbarWidgets,
    DataAccuracyNotice,
    LayerLoadErrors,
    stackPanels,
    TOOLBARS,
} from './ui';
import { GISApplication } from '@/components';
import type { AppWidgetsRecord, Subscription } from '@/components';
import type { LibMap } from '@/components/mapping';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import { MapUIShell } from '@/ui/mapShell';
import { Panel } from '@/ui/panel';
import { Popup } from '@/ui/popup';
import { DragButton } from '@/widgets/dragButton';
import { ZoomControl } from '@/widgets/zoomControl';

/** The elements of the template that the application works with. */
interface ExampleWidgets extends AppWidgetsRecord {
    infoPanel: Panel;
    clickPopup: Popup;
    clickBody: HTMLElement;
    loadErrors: LayerLoadErrors;
}

/**
 * Example application: shows the clicked coordinates in a popup, and has
 * toolbars made by the `ToolbarBuilder` from `ui/toolbars.constants.ts`: two on
 * the right (buttons that move the map, and buttons that show a search of
 * places, help, the clicks and the layers in a panel) and two in the bottom
 * corners, whose panels grow upwards. The map is full size: the page gives the
 * application the whole window. The "Map info" panel is placed against the map
 * and capped to its room, so a small window shows it narrower. The map has the scale line of its
 * engine, and a `ZoomControl` widget (the zoom buttons and a slider) that the
 * application puts in the free area of the shell.
 *
 * The layers of the map are in `config/`, a file for each (`config.json` has
 * the groups and the order). They go to the `AppState`, which is what the
 * widgets share: the table of contents of the layers (the "Layers" tool) tells
 * the state what the user does with them, turning one on or off or moving it,
 * and `connectMapLayers()` has the map do what the state says.
 *
 * It has a layout of its own: a title bar over the map, instead of the base
 * application's map alone. The template declares what is there from the start,
 * as tags: the `MapUIShell`, with the info panel, the click popup and two
 * notices in it (the accuracy of the data, and the layers that did not load).
 * The template says `mapHost()` is the shell: the map uses that shell as it is,
 * instead of creating one inside an element. The toolbars, which need the map,
 * are added in `initialize()`.
 */
class GISApplicationExample extends GISApplication<ExampleWidgets> {
    static readonly tagName: string = 'gis-application-example';

    /** The clicks of the map, newest first: what the "Clicks" tool shows. */
    #clicks = new ClickHistory();
    #clickSubscription: Subscription | null = null;

    /** The shell of the template is the map's host. */
    override mapHost(): HTMLElement {
        return this.elems['map-shell'];
    }

    /** Gives the info panel its text, and the popup the shell to stay inside. */
    afterRender(): void {
        super.afterRender();
        const { infoPanel, clickPopup } = this.widgets;

        infoPanel.content = createInfoText();
        // The map is smaller than the window: stay inside it, not the window.
        clickPopup.boundary = this.elems['map-shell'];
    }

    /** A title bar and, under it, the map shell, which takes the rest. */
    html(): string {
        const { tagName: shell } = MapUIShell;
        const { tagName: panel } = Panel;
        const { tagName: popup } = Popup;
        const { tagName: handle } = DragButton;
        const { tagName: notice } = DataAccuracyNotice;
        const { tagName: loadErrors } = LayerLoadErrors;

        return `
            <header class="example-header">
                <h1>GIS application example</h1>
            </header>
            <${shell} class="example-map" data-elem="map-shell">
                <!-- Not in a toolbar: placed against the map, in the shell's
                     free area (what has no \`slot\`). Its CSS (\`.info-panel\`)
                     caps it to the room the map has left. (The zoom control
                     sits in the top-left corner.) -->
                <${panel} class="info-panel" label="Map info" open data-elem="infoPanel" data-app-widget></${panel}>

                <!-- Shows where the map was clicked. The handle in its header
                     moves the popup that holds it. -->
                <${popup} label="Clicked point" data-elem="clickPopup" data-app-widget>
                    <${handle} slot="actions" icon="fa-solid fa-grip-vertical" title="Move" target="popup-component"></${handle}>
                    <div data-elem="clickBody" data-app-widget></div>
                </${popup}>

                <!-- Notices over the map, one under the other (\`.map-notices\`
                     places them): the accuracy of the data, and the layers that
                     did not load, which shows only when one does not. -->
                <div class="map-notices">
                    <${notice}></${notice}>
                    <${loadErrors} data-elem="loadErrors" data-app-widget></${loadErrors}>
                </div>
            </${shell}>
        `;
    }

    /** Mounts the map, as the base does, and puts the widgets on it. */
    override initialize(map: LibMap): void {
        super.initialize(map);

        // The layers of the config are in the state, and the map draws them
        // as the state says. This is before the table of contents, which
        // shows what is in the state.
        AppState.initializeLayers(appConfig.layers);
        connectMapLayers(map, AppState);
        this.widgets.loadErrors.connect(map, AppState);

        const widgets = createToolbarWidgets(map, this.#clicks);
        const toolbars = new ToolbarBuilder(map.shell, widgets).buildMany(
            TOOLBARS
        );
        connectSearch(widgets.search, map, toolbars.panels.toolbox);

        // The scale line is the one of the map engine, not a widget of ours.
        map.addScaleLine({ units: 'metric', minWidth: 100, maxWidth: 200 });

        // A widget does not place itself: the application says where. The
        // zoom control goes in the free area of the shell (`manual`), which has
        // no layout: `gis-application-example.css` places it.
        map.shell.addContent(
            new ZoomControl().configure({ map, slider: true }),
            'manual'
        );

        // The panel opened last is in front, whichever corner it is in.
        stackPanels(
            Object.values(toolbars).map(({ toolbox }) => toolbox),
            [this.widgets.infoPanel]
        );

        this.#clickSubscription?.remove();
        this.#clickSubscription = map.on('singleclick', this.#onMapClick);
    }

    /** Shows the clicked coordinates in the popup and in the clicks panel. */
    #onMapClick = (payload: object): void => {
        const { clickPopup, clickBody } = this.widgets;
        const { coordinate, originalEvent } = payload as MapBrowserEvent;
        const [lon, lat] = toLonLat(coordinate);
        const { clientX, clientY } = originalEvent as MouseEvent;

        const text = `${lon.toFixed(4)}, ${lat.toFixed(4)}`;

        clickBody.textContent = text;
        clickPopup.showAt(clientX, clientY);
        this.#clicks.addClick(text);
    };
}

customElements.define(GISApplicationExample.tagName, GISApplicationExample);

export { GISApplicationExample };
