// @vitest-environment jsdom
import BaseEvent from 'ol/events/Event.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubResizeObserver } from '../mapping/stub-resize-observer';
import { appConfig } from '../../examples/app/config/config';
import { GISApplicationExample } from '../../examples/app/gis-application-example';
import { AppMap } from '../../examples/app/map/app-map';
import { AppState } from '../../examples/app/state';
import type { MapConfig } from '@/components/mapping';
import type { Toolbox } from '@/ui/toolbox';

beforeEach(() => {
    stubResizeObserver();
    AppState.initializeLayers(appConfig.layers);
});

afterEach(() => {
    document.body.replaceChildren();
    AppState.initializeLayers([]);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const CONFIG: MapConfig = { center: [-96.8, 71.4], zoom: 3 };

/** A map that is not drawn: jsdom has no canvas to draw it on. */
class UndrawnMap extends AppMap {
    protected override setTarget(): void {}

    /** The user clicks the map. */
    click(): void {
        this.olMap.dispatchEvent(
            Object.assign(new BaseEvent('singleclick'), {
                coordinate: [0, 0],
                originalEvent: new MouseEvent('click', {
                    clientX: 10,
                    clientY: 20,
                }),
            })
        );
    }
}

/** The application in the page, with a map, and the toolboxes it built. */
const create = () => {
    const app = new GISApplicationExample();
    document.body.appendChild(app);
    const map = new UndrawnMap(CONFIG);
    app.initialize(map);

    const { toc, legend, filter, search, home, aoi, layerLoadErrors } =
        app.widgets;
    const showLayer = vi
        .spyOn(filter, 'showLayer')
        .mockImplementation(() => {});
    const showError = vi
        .spyOn(layerLoadErrors, 'showLayer')
        .mockImplementation(() => {});
    const toolbox = (corner: string): Toolbox =>
        document.querySelector<Toolbox>(`.${corner}-toolbox`)!;

    return {
        app,
        map,
        toc,
        legend,
        filter,
        search,
        home,
        aoi,
        showLayer,
        showError,
        layerTools: toolbox('top-right'),
        searchTools: toolbox('top-left'),
        legendTools: toolbox('bottom-right'),
    };
};

/** The user presses a badge of a layer. */
const pressBadge = (source: HTMLElement, id: string, badgeId: string): void => {
    source.dispatchEvent(
        new CustomEvent('badgeclick', {
            detail: { id, badgeId },
            bubbles: true,
        })
    );
};

describe('GISApplicationExample', () => {
    describe('the tools of the toolbars', () => {
        it('are tags of the template, and the toolbars hold them', () => {
            const {
                toc,
                filter,
                legend,
                home,
                search,
                layerTools,
                searchTools,
                legendTools,
            } = create();

            expect(layerTools.contains(toc)).toBe(true);
            expect(layerTools.contains(filter)).toBe(true);
            expect(legendTools.contains(legend)).toBe(true);
            expect(searchTools.contains(home)).toBe(true);
            expect(searchTools.contains(search)).toBe(true);
        });

        it('has the area of interest in the top-left toolbox, as a tool of its own', () => {
            const { aoi, searchTools } = create();

            expect(searchTools.contains(aoi)).toBe(true);
        });

        it('are given the map, those that act on it: the home button sends it home', () => {
            const { home, map } = create();
            const zoomToHome = vi
                .spyOn(map, 'zoomToHome')
                .mockImplementation(() => {});

            home.click();

            expect(zoomToHome).toHaveBeenCalledTimes(1);
        });

        it('are given the map, those that act on it: the search moves it to the place that is picked', () => {
            const { search, map } = create();
            const zoomTo = vi.spyOn(map, 'zoomTo').mockImplementation(() => {});

            search.dispatchEvent(
                new CustomEvent('valuechange', {
                    detail: { value: { latitude: 45.4, longitude: -75.7 } },
                })
            );

            expect(zoomTo).toHaveBeenCalledWith(-75.7, 45.4);
        });
    });

    describe('the search', () => {
        it('closes its panel when a place is picked', () => {
            const { map, search, searchTools } = create();
            vi.spyOn(map, 'zoomTo').mockImplementation(() => {});
            searchTools.active = 'search';

            search.dispatchEvent(
                new CustomEvent('valuechange', {
                    detail: { value: { latitude: 45.4, longitude: -75.7 } },
                })
            );

            expect(searchTools.active).toBeNull();
        });

        it('has the focus when its panel opens, and not when it closes', () => {
            const { search, searchTools } = create();
            const focus = vi.spyOn(search, 'focus');

            searchTools.active = 'search';
            expect(focus).toHaveBeenCalledTimes(1);

            searchTools.active = null;
            expect(focus).toHaveBeenCalledTimes(1);
        });
    });

    describe('when the funnel of a layer is pressed', () => {
        it('opens the filter', () => {
            const { toc, layerTools } = create();

            pressBadge(toc, 'earthquakes', 'filtered');

            expect(layerTools.active).toBe('filter');
        });

        it('has the filter show that layer', () => {
            const { toc, showLayer } = create();

            pressBadge(toc, 'earthquakes', 'filtered');

            expect(showLayer).toHaveBeenCalledTimes(1);
            expect(showLayer).toHaveBeenCalledWith('earthquakes');
        });

        it('opens the filter from the table of contents, which was the tool that was open', () => {
            const { toc, layerTools } = create();
            layerTools.active = 'toc';

            pressBadge(toc, 'earthquakes', 'filtered');

            expect(layerTools.active).toBe('filter');
        });
    });

    describe('when the funnel of a layer is pressed in the legend', () => {
        it('opens the filter with that layer, as in the table of contents', () => {
            const { legend, layerTools, showLayer } = create();

            pressBadge(legend, 'earthquakes', 'filtered');

            expect(layerTools.active).toBe('filter');
            expect(showLayer).toHaveBeenCalledWith('earthquakes');
        });

        it('does nothing for another badge', () => {
            const { legend, layerTools, showLayer, showError } = create();

            pressBadge(legend, 'railways', 'other');

            expect(layerTools.active).toBeNull();
            expect(showLayer).not.toHaveBeenCalled();
            expect(showError).not.toHaveBeenCalled();
        });
    });

    it('does nothing for a badge of the table of contents that is not one it knows', () => {
        const { toc, layerTools, showLayer, showError } = create();
        layerTools.active = 'toc';

        pressBadge(toc, 'railways', 'other');

        expect(layerTools.active).toBe('toc');
        expect(showLayer).not.toHaveBeenCalled();
        expect(showError).not.toHaveBeenCalled();
    });

    describe('when the triangle of a layer that could not load is pressed', () => {
        it('takes the user to the line of that layer in the pill of the errors', () => {
            const { toc, showError } = create();

            pressBadge(toc, 'railways', 'failed');

            expect(showError).toHaveBeenCalledTimes(1);
            expect(showError).toHaveBeenCalledWith('railways');
        });

        it('does the same from the legend', () => {
            const { legend, showError } = create();

            pressBadge(legend, 'railways', 'failed');

            expect(showError).toHaveBeenCalledWith('railways');
        });

        it('leaves the tool that is open as it is, and does not open the filter', () => {
            const { toc, layerTools, showLayer } = create();
            layerTools.active = 'toc';

            pressBadge(toc, 'railways', 'failed');

            expect(layerTools.active).toBe('toc');
            expect(showLayer).not.toHaveBeenCalled();
        });
    });

    describe('when the filter asks for the table of contents', () => {
        it('opens it', () => {
            const { filter, layerTools } = create();
            layerTools.active = 'filter';

            filter.dispatchEvent(
                new CustomEvent('tocrequest', { bubbles: true })
            );

            expect(layerTools.active).toBe('toc');
        });

        it('does not have the filter show a layer', () => {
            const { filter, showLayer } = create();

            filter.dispatchEvent(
                new CustomEvent('tocrequest', { bubbles: true })
            );

            expect(showLayer).not.toHaveBeenCalled();
        });
    });

    describe('the area of interest', () => {
        it('starts drawing when its tool is opened', () => {
            const { aoi, searchTools } = create();
            expect(aoi.active).toBe(false);

            searchTools.active = 'aoi';

            expect(aoi.active).toBe(true);
        });

        it('is put away when another tool opens', () => {
            const { aoi, searchTools } = create();
            searchTools.active = 'aoi';

            searchTools.active = 'search';

            expect(aoi.active).toBe(false);
        });

        it('is put away when the panel closes', () => {
            const { aoi, searchTools } = create();
            searchTools.active = 'aoi';

            searchTools.active = null;

            expect(aoi.active).toBe(false);
        });

        it('does not let a click on the map show its coordinates while it draws', () => {
            const { map, app, searchTools } = create();
            searchTools.active = 'aoi';
            const showAt = vi
                .spyOn(app.widgets.clickPopup, 'showAt')
                .mockImplementation(() => {});

            map.click();

            expect(showAt).not.toHaveBeenCalled();
        });

        it('lets a click on the map show its coordinates when it is put away', () => {
            const { map, app, searchTools } = create();
            searchTools.active = 'aoi';
            searchTools.active = null;
            const showAt = vi
                .spyOn(app.widgets.clickPopup, 'showAt')
                .mockImplementation(() => {});

            map.click();

            expect(showAt).toHaveBeenCalledWith(10, 20);
        });

        it('lets a click on the map show its coordinates when no tool was ever opened', () => {
            const { map, app } = create();
            const showAt = vi
                .spyOn(app.widgets.clickPopup, 'showAt')
                .mockImplementation(() => {});

            map.click();

            expect(showAt).toHaveBeenCalledWith(10, 20);
        });
    });
});
