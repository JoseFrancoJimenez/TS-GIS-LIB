import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import './gis-application-example.css';
import {
    createToolbarWidgets,
    FILTER_TOOL,
    SEARCH_TOOL,
    stackPanels,
    TOC_TOOL,
    TOOLBARS,
} from './toolbars';
import {
    BADGES,
    DataAccuracyNotice,
    LayerLoadErrors,
    TOC_REQUEST_EVENT,
} from './ui';
import type { LayersFilter, LayersLegend, LayersToc } from './ui';
import type { ExampleWidgets } from './gis-application-example.types';
import { GISApplication } from '@/components';
import type { Subscription } from '@/components';
import type { LibMap } from '@/components/mapping';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import { MapUIShell } from '@/ui/mapShell';
import { Popup } from '@/ui/popup';
import type { Toolbox, ToolChangeDetail } from '@/ui/toolbox';
import { DragButton } from '@/widgets/dragButton';
import type { LegendBadgeClickDetail } from '@/widgets/legend';
import type { TocBadgeClickDetail } from '@/widgets/toc';
import { ZoomControl } from '@/widgets/zoomControl';

/**
 * Connects the table of contents, the legend and the filter, which do not know
 * each other, nor the toolboxes they are in: it is this function, the composer,
 * that listens to them. The table of contents and the filter are two tools of
 * the same toolbox.
 *
 * - The funnel of a layer that is filtered (a badge of the toc and of the legend
 *   that can be pressed) opens the filter, with that layer picked, so that the
 *   user sees what it is filtered by and can change it or remove it.
 * - The button of the notice of the filter, which asks for a layer that is
 *   hidden to be turned on, opens the table of contents.
 */
const connectLayerTools = (
    toc: LayersToc,
    legend: LayersLegend,
    filter: LayersFilter,
    toolbox: Toolbox
): void => {
    const onBadgeClick = (event: Event): void => {
        const { id, badgeId } = (
            event as CustomEvent<TocBadgeClickDetail | LegendBadgeClickDetail>
        ).detail;
        if (badgeId !== BADGES.filtered.id) return;

        filter.showLayer(id);
        toolbox.active = FILTER_TOOL;
    };

    const onTocRequest = (): void => {
        toolbox.active = TOC_TOOL;
    };

    toc.addEventListener('badgeclick', onBadgeClick);
    legend.addEventListener('badgeclick', onBadgeClick);
    filter.addEventListener(TOC_REQUEST_EVENT, onTocRequest);
};

/**
 * Example application, laid out as the one it follows: a title bar over the map,
 * which takes the rest of the window, and a toolbar in each corner that opens
 * its tools in a panel (`toolbars/toolbars.constants.ts`, made by the
 * `ToolbarBuilder`). A click on the map shows its coordinates in a popup.
 *
 * The layers of the map are in `config/`, a file for each (`config.json` has
 * the groups and the order). They go to the `AppState` (`main.ts` puts them
 * there before anything else), which is what the widgets and the map share, and
 * none of them is connected to another: the table of contents of the layers
 * (the "Table of contents" tool) tells the state what the user does with them,
 * turning one on or off or moving it, the legend shows the ones that are on, the
 * filter and the pill of the layers that did not load follow the state too, and
 * the map (`AppMap`) does what the state says. What is left for this class is
 * what the state does not know: the toolbars, which tool is open, and where the
 * widgets are. The map has the scale line of its engine, and a `ZoomControl`
 * widget (the zoom buttons and a slider) at the top left, over the toolbar of
 * that corner.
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
                    <${loadErrors}></${loadErrors}>
                </div>
            </${shell}>
        `;
    }

    /** Mounts the map, as the base does, and puts the widgets on it. */
    override initialize(map: LibMap): void {
        super.initialize(map);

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

        // The search moves the map and clears its text itself. What is up to
        // the application is the panel it is in: a place that is picked closes
        // it, and opening it gives the field the focus.
        const searchPanel = toolbars.topLeft.toolbox;
        const onSearchPick = (): void => {
            searchPanel.active = null;
        };
        const onToolChange = (event: Event): void => {
            const { active } = (event as CustomEvent<ToolChangeDetail>).detail;
            if (active === SEARCH_TOOL) widgets.search.focus();
        };
        widgets.search.addEventListener('valuechange', onSearchPick);
        searchPanel.addEventListener('toolchange', onToolChange);

        connectLayerTools(
            widgets.toc,
            widgets.legend,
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

export { GISApplicationExample, connectLayerTools };
