import type MapBrowserEvent from 'ol/MapBrowserEvent';
import { toLonLat } from 'ol/proj';
import './gis-application-example.css';
import './toolbars/toolbars.css';
import {
    AOI_TOOL,
    FILTER_TOOL,
    SEARCH_TOOL,
    stackPanels,
    TOC_TOOL,
    TOOLBARS,
} from './toolbars';
import {
    AreaOfInterest,
    BADGES,
    DataAccuracyNotice,
    LayerLoadErrors,
    LayersFilter,
    LayersLegend,
    LayersToc,
    TOC_REQUEST_EVENT,
} from './ui';
import type { ExampleWidgets } from './gis-application-example.types';
import { createGeoNamesSource, formatPlace, GEONAMES_EN } from './geonames';
import { GISApplication } from '@/components';
import type { Subscription } from '@/components';
import type { OlLibMap } from '@/components/mapping';
import { ToolbarBuilder } from '@/components/toolbar-builder';
import type { BuiltToolbar } from '@/components/toolbar-builder';
import { MapUIShell } from '@/ui/mapShell';
import { Popup } from '@/ui/popup';
import type { ToolChangeDetail } from '@/ui/toolbox';
import { DragButton } from '@/widgets/dragButton';
import { HomeButton } from '@/widgets/homeButton';
import type { LegendBadgeClickDetail } from '@/widgets/legend';
import { LocationSearch } from '@/widgets/locationSearch';
import type { GisTocBadgeClickDetail } from '@/widgets/gisToc';
import { ZoomControl } from '@/widgets/zoomControl';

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
 * data, and the layers that did not load), and the tools of the toolbars (the
 * home button, the area of interest, the search, the table of contents, the
 * filter and the legend).
 * The template says `mapHost()` is the shell: the map uses that shell as it is,
 * instead of creating one inside an element. `initialize()` gives the map to
 * the tools that act on it, hands them all to the `ToolbarBuilder`, which moves
 * each one to its toolbar or its panel, and connects the ones that need each
 * other, and the toolbox they are in. The zoom control is added there too.
 */
class GISApplicationExample extends GISApplication<ExampleWidgets> {
    static readonly tagName: string = 'gis-application-example';

    #clickSubscription: Subscription | null = null;

    /** The toolbars `initialize()` built, by corner. */
    #toolbars: Record<string, BuiltToolbar> = {};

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
        const { tagName: home } = HomeButton;
        const { tagName: search } = LocationSearch;
        const { tagName: aoi } = AreaOfInterest;
        const { tagName: toc } = LayersToc;
        const { tagName: filter } = LayersFilter;
        const { tagName: legend } = LayersLegend;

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
                    <${loadErrors} data-elem="layerLoadErrors" data-app-widget></${loadErrors}>
                </div>
            </${shell}>

            <!-- The tools of the toolbars. They are tags, like what else is
                 there from the start: initialize() hands them to the
                 ToolbarBuilder, which moves each one to its toolbar or its
                 panel. The search is as wide as the panel (toolbars.css). -->
            <${home} data-elem="home" data-app-widget></${home}>
            <${aoi} data-elem="aoi" data-app-widget></${aoi}>
            <${search} class="location-search" data-elem="search" data-app-widget></${search}>
            <${toc} data-elem="toc" data-app-widget></${toc}>
            <${filter} data-elem="filter" data-app-widget></${filter}>
            <${legend} data-elem="legend" data-app-widget></${legend}>
        `;
    }

    /**
     * Mounts the map, as the base does, and puts the widgets on it. The map is
     * one of OpenLayers: the area of interest draws with its draw tools.
     */
    override initialize(map: OlLibMap): void {
        super.initialize(map);

        // A widget does not place itself: the application says where. The
        // zoom control goes first in the top-left corner, so the toolbar of
        // that corner, which is added next, is under it.
        map.shell.addContent(
            new ZoomControl().configure({ map, slider: true }),
            'topLeft'
        );

        // The tools that act on the map are given it; the rest follow the state.
        const { home, search, aoi } = this.widgets;
        home.configure({ map });
        search.configure({
            map,
            source: createGeoNamesSource(GEONAMES_EN),
            itemLabel: formatPlace,
        });
        aoi.configure({ map });

        // The builder makes the toolboxes and the application puts each one in
        // its corner, after the zoom control.
        this.#toolbars = new ToolbarBuilder(this.widgets).buildMany(TOOLBARS);
        const { topLeft, topRight, bottomRight } = this.#toolbars;
        map.shell.addContent(topLeft.toolbox, 'topLeft');
        map.shell.addContent(topRight.toolbox, 'topRight');
        map.shell.addContent(bottomRight.toolbox, 'bottomRight');
        this.#connectSearch();
        this.#connectAreaOfInterest();
        this.#connectLayerTools();

        // The scale line is the one of the map engine, not a widget of ours.
        map.addScaleLine({ units: 'metric', minWidth: 100, maxWidth: 200 });

        // The panel opened last is in front, whichever corner it is in.
        stackPanels(
            Object.values(this.#toolbars).map(({ toolbox }) => toolbox)
        );

        this.#clickSubscription?.remove();
        this.#clickSubscription = map.on('singleclick', this.#onMapClick);
    }

    /**
     * Connects the search to the panel it is in: a place that is picked closes
     * it (the search moves the map and clears its text itself), and opening it
     * gives the field the focus.
     */
    #connectSearch(): void {
        this.widgets.search.addEventListener('valuechange', this.#onSearchPick);
        this.#toolbars.topLeft.toolbox.addEventListener(
            'toolchange',
            this.#onSearchToolChange
        );
    }

    /**
     * Connects the area of interest to the panel it is in: it draws while its
     * tool is open, and is turned off when the tool is put away (another one
     * opens, or the panel closes), so that the map is not drawn on with nothing
     * to show it.
     */
    #connectAreaOfInterest(): void {
        this.#toolbars.topLeft.toolbox.addEventListener(
            'toolchange',
            this.#onAreaOfInterestToolChange
        );
    }

    /**
     * Connects the table of contents, the legend, the filter and the pill of the
     * layers that did not load, which do not know each other, nor the toolbox
     * they are in: it is the application, the composer, that listens to them.
     * The table of contents and the filter are two tools of the same toolbox.
     *
     * - The funnel of a layer that is filtered (a badge of the toc and of the
     *   legend that can be pressed) opens the filter, with that layer picked, so
     *   that the user sees what it is filtered by and can change it or remove it.
     * - The triangle of a layer that could not be loaded (the other badge that
     *   can be pressed) takes the user to the line of that layer in the pill of
     *   the layers that did not load, where it can be tried again.
     * - The button of the notice of the filter, which asks for a layer that is
     *   hidden to be turned on, opens the table of contents.
     */
    #connectLayerTools(): void {
        const { toc, legend, filter } = this.widgets;

        toc.addEventListener('badgeclick', this.#onBadgeClick);
        legend.addEventListener('badgeclick', this.#onBadgeClick);
        filter.addEventListener(TOC_REQUEST_EVENT, this.#onTocRequest);
    }

    #onSearchPick = (): void => {
        this.#toolbars.topLeft.toolbox.active = null;
    };

    #onSearchToolChange = (event: Event): void => {
        const { active } = (event as CustomEvent<ToolChangeDetail>).detail;
        if (active === SEARCH_TOOL) this.widgets.search.focus();
    };

    #onAreaOfInterestToolChange = (event: Event): void => {
        const { active } = (event as CustomEvent<ToolChangeDetail>).detail;
        const { aoi } = this.widgets;

        if (active === AOI_TOOL) aoi.start();
        else aoi.stop();
    };

    #onBadgeClick = (event: Event): void => {
        const { id, badgeId } = (
            event as CustomEvent<
                GisTocBadgeClickDetail | LegendBadgeClickDetail
            >
        ).detail;

        if (badgeId === BADGES.filtered.id) {
            this.widgets.filter.showLayer(id);
            this.#toolbars.topRight.toolbox.active = FILTER_TOOL;
        } else if (badgeId === BADGES.failed.id) {
            this.widgets.layerLoadErrors.showLayer(id);
        }
    };

    #onTocRequest = (): void => {
        this.#toolbars.topRight.toolbox.active = TOC_TOOL;
    };

    /**
     * Shows the clicked coordinates in the popup, unless the area of interest is
     * drawing or selecting: then a click draws or selects, and is not a question
     * about where it was.
     */
    #onMapClick = (payload: object): void => {
        if (this.widgets.aoi.active) return;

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
