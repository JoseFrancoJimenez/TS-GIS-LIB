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
import { ScaleLine } from '@/widgets/scaleLine';
import { ZoomSlider } from '@/widgets/zoomSlider';

/** The elements of the template that the application works with. */
interface ExampleWidgets extends AppWidgetsRecord {
    infoPanel: Panel;
    clickPopup: Popup;
    clickBody: HTMLElement;
}

/**
 * Example application: shows the clicked coordinates in a popup, and has
 * toolbars made by the `ToolbarBuilder` from `ui/toolbars.constants.ts`: two on
 * the right (buttons that move the map, and buttons that show a search of
 * places, help, the clicks and the layers in a panel) and two in the bottom
 * corners, whose panels grow upwards. The map is small on purpose, to see how
 * the panels behave when there is little room. The "Map info" panel is placed
 * against the map and capped to its room. The map has a scale line and a
 * zoom slider, widgets of the library that the application puts in its corners.
 *
 * The layers of the map are in `config/`, a file for each (`config.json` has
 * the groups and the order). They go to the `AppState`, which is what the
 * widgets share: the table of contents of the layers (the "Layers" tool) tells
 * the state what the user does with them, turning one on or off or moving it,
 * and `connectMapLayers()` has the map do what the state says.
 *
 * It has a layout of its own: a title bar over the map, instead of the base
 * application's map alone. The template declares what is there from the start,
 * as tags: the `MapUIShell`, with the info panel and the click popup in it. The
 * template says `mapHost()` is the shell: the map uses that shell as it is,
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

        return `
            <header class="example-header">
                <h1>GIS application example</h1>
            </header>
            <${shell} class="example-map" data-elem="map-shell">
                <!-- Not in a toolbar: placed against the map, in the shell's
                     free area (what has no \`slot\`). Its CSS (\`.info-panel\`)
                     caps it to the room the map has left. (The OpenLayers
                     zoom control and the zoom slider sit in the top-left
                     corner.) -->
                <${panel} class="info-panel" label="Map info" open data-elem="infoPanel" data-app-widget></${panel}>

                <!-- Shows where the map was clicked. The handle in its header
                     moves the popup that holds it. -->
                <${popup} label="Clicked point" data-elem="clickPopup" data-app-widget>
                    <${handle} slot="actions" icon="fa-solid fa-grip-vertical" title="Move" target="popup-component"></${handle}>
                    <div data-elem="clickBody" data-app-widget></div>
                </${popup}>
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

        const widgets = createToolbarWidgets(map, this.#clicks);
        const toolbars = new ToolbarBuilder(map.shell, widgets).buildMany(
            TOOLBARS
        );
        connectSearch(widgets.search, map, toolbars.panels.toolbox);

        // A widget does not place itself: the application says the corner.
        // The scale line goes after the toolbar of its corner, so it is above
        // it (the corner grows upwards), not over the attribution at the
        // bottom of the map. The slider is under the zoom buttons (CSS).
        map.shell.addContent(
            new ScaleLine().configure({
                map,
                units: 'metric',
                minWidth: 100,
                maxWidth: 200,
            }),
            'bottomLeft'
        );
        map.shell.addContent(
            new ZoomSlider().configure({ map, label: 'Map zoom control' }),
            'topLeft'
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
