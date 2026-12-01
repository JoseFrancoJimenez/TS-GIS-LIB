import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import './gis-application-example.css';
import { appConfig } from './config';
import { connectMapLayers } from './map';
import { AppState } from './state';
import {
    connectLayerTools,
    connectSearch,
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
import { Popup } from '@/ui/popup';
import { DragButton } from '@/widgets/dragButton';
import { ZoomControl } from '@/widgets/zoomControl';

/** The elements of the template that the application works with. */
interface ExampleWidgets extends AppWidgetsRecord {
    clickPopup: Popup;
    clickBody: HTMLElement;
    loadErrors: LayerLoadErrors;
}

/**
 * Example application, laid out as the one it follows: a title bar over the map,
 * which takes the rest of the window, and a toolbar in each corner that opens
 * its tools in a panel (`ui/toolbars.constants.ts`, made by the
 * `ToolbarBuilder`). A click on the map shows its coordinates in a popup.
 *
 * The layers of the map are in `config/`, a file for each (`config.json` has
 * the groups and the order). They go to the `AppState`, which is what the
 * widgets share: the table of contents of the layers (the "Table of contents"
 * tool) tells the state what the user does with them, turning one on or off or
 * moving it, the legend shows the ones that are on, and `connectMapLayers()`
 * has the map do what the state says. The map has the scale line of its
 * engine, and a `ZoomControl` widget (the zoom buttons and a slider) at the top
 * left, over the toolbar of that corner.
 *
 * The template declares what is there from the start, as tags: the
 * `MapUIShell`, with the click popup and two notices in it (the accuracy of the
 * data, and the layers that did not load). The template says `mapHost()` is the
 * shell: the map uses that shell as it is, instead of creating one inside an
 * element. The toolbars and the zoom control, which need the map, are added in
 * `initialize()`.
 */
class GISApplicationExample extends GISApplication<ExampleWidgets> {
    static readonly tagName: string = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    /** The shell of the template is the map's host. */
    override mapHost(): HTMLElement {
        return this.elems['map-shell'];
    }

    /** Gives the popup the shell to stay inside. */
    afterRender(): void {
        super.afterRender();

        // The window has the title bar too: stay inside the map, not the window.
        this.widgets.clickPopup.boundary = this.elems['map-shell'];
    }

    /** A title bar and, under it, the map shell, which takes the rest. */
    html(): string {
        const { tagName: shell } = MapUIShell;
        const { tagName: popup } = Popup;
        const { tagName: handle } = DragButton;
        const { tagName: notice } = DataAccuracyNotice;
        const { tagName: loadErrors } = LayerLoadErrors;

        return `
            <header class="example-header">
                <h1>GIS application example</h1>
            </header>
            <${shell} class="example-map" data-elem="map-shell">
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

        // A widget does not place itself: the application says where. The
        // zoom control goes first in the top-left corner, so the toolbar of
        // that corner, which is added next, is under it.
        map.shell.addContent(
            new ZoomControl().configure({ map, slider: true }),
            'topLeft'
        );

        const widgets = createToolbarWidgets(map);
        const toolbars = new ToolbarBuilder(map.shell, widgets).buildMany(
            TOOLBARS
        );
        connectSearch(widgets.search, map, toolbars.topLeft.toolbox);
        connectLayerTools(
            widgets.toc,
            widgets.filter,
            toolbars.topRight.toolbox
        );

        // The scale line is the one of the map engine, not a widget of ours.
        map.addScaleLine({ units: 'metric', minWidth: 100, maxWidth: 200 });

        // The panel opened last is in front, whichever corner it is in.
        stackPanels(Object.values(toolbars).map(({ toolbox }) => toolbox));

        this.#clickSubscription?.remove();
        this.#clickSubscription = map.on('singleclick', this.#onMapClick);
    }

    /** Shows the clicked coordinates in the popup. */
    #onMapClick = (payload: object): void => {
        const { clickPopup, clickBody } = this.widgets;
        const { coordinate, originalEvent } = payload as MapBrowserEvent;
        const [lon, lat] = toLonLat(coordinate);
        const { clientX, clientY } = originalEvent as MouseEvent;

        clickBody.textContent = `${lon.toFixed(4)}, ${lat.toFixed(4)}`;
        clickPopup.showAt(clientX, clientY);
    };
}

customElements.define(GISApplicationExample.tagName, GISApplicationExample);

export { GISApplicationExample };
