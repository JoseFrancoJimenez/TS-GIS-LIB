import './gis-application.css';
import * as AppConstants from './gis-application.constants';
import { WebComponent } from '@/components';
import { LibMap } from '@/components/mapping/map.types';

const css = AppConstants.CSS_CLASSES;

type AppWidgetsRecord = Record<string, HTMLElement>;

/**
 * GISApplication is the base component for GIS-enabled applications.
 *
 * **Usage:**
 * ```typescript
 *
 * const mapConfig = {...};
 * const libMap = new OlLibMap(mapConfig);
 *
 * const gisApp = new GISApplication();
 * document.getElementById('app').appendChild(gisApp);
 * gisApp.initialize(libMap); // Mounts the map into `mapHost()` (`map-container` by default);
 *
 * const mapShell = gisApp.map.shell;
 * mapShell.addContent(widget, 'topLeft');
 * ```
 *
 * **Extending GISApplication:**
 * Subclasses can override `html()` to customize layout. By default the map is
 * mounted into the `data-elem="map-container"` element, where it creates its
 * `MapUIShell`; override `mapHost()` to pick another element.
 *
 * ```typescript
 * class CustomApp extends GISApplication {
 *   html() {
 *     return `
 *       <div class='app'>
 *         <div class='toolbar'><!-- custom toolbar --></div>
 *         <div data-elem="map-container"></div>
 *       </div>
 *     `;
 *   }
 *
 *   initialize(map: LibMap) {
 *     super.initialize(map);
 *     // custom logic
 *   }
 * }
 * ```
 *
 * To instantiate the shell in the template yourself (e.g. with `map-position`
 * children), point `mapHost()` at it. This will attach the map to that element's
 * inner map container.
 *
 * ```typescript
 * class ShellApp extends GISApplication {
 *   html() {
 *     return `
 *       <map-ui-shell data-elem="map-shell">
 *         <div map-position="topLeft"><!-- overlay --></div>
 *       </map-ui-shell>
 *     `;
 *   }
 *
 *   protected mapHost() {
 *     return this.elems['map-shell'];
 *   }
 * }
 * ```
 *
 * **App widgets:**
 * Elements that have both `data-elem="name"` and the `data-app-widget` attribute
 * are also exposed through `this.widgets` (keyed by their `data-elem` name).
 * Pass a type argument for typed access.
 *
 * ```typescript
 * interface MyWidgets extends AppWidgetsRecord {
 *   toolbar: HTMLElement;
 * }
 *
 * class CustomApp extends GISApplication<MyWidgets> {
 *   html() {
 *     return `
 *       <div data-elem="toolbar" data-app-widget></div>
 *       <div data-elem="map-container"></div>
 *     `;
 *   }
 * }
 * ```
 */
class GISApplication<
    W extends AppWidgetsRecord = AppWidgetsRecord,
> extends WebComponent {
    #map: LibMap | null = null;
    #widgets: W | null = null;

    static readonly tagName: string = AppConstants.tagName;

    /**
     * Map of named elements flagged with `data-app-widget`, populated by `render()`.
     *
     * @throws Error if accessed before the component has rendered
     */
    get widgets(): W {
        if (!this.#widgets) {
            throw new Error('widgets accessed before render() was called.');
        }
        return this.#widgets;
    }

    /**
     * Adds the host class and derives `widgets` from the `elems` populated by `render()`.
     */
    afterRender(): void {
        // Styles hang off a class, not the tag, so subclasses registered under
        // their own tag name are laid out the same way.
        this.classList.add(css.host);

        const widgets: AppWidgetsRecord = {};
        for (const [name, element] of Object.entries(this.elems)) {
            if (element.hasAttribute('data-app-widget')) {
                widgets[name] = element;
            }
        }
        this.#widgets = widgets as W;
    }

    refreshElems(): void {
        super.refreshElems();
        this.#widgets = null;
    }

    /**
     * Gets the map passed to `initialize()`.
     *
     * @returns The LibMap instance
     * @throws Error if accessed before `initialize()` was called
     */
    get map(): LibMap {
        if (!this.#map) {
            throw new Error('map accessed before initialize() was called.');
        }
        return this.#map;
    }

    /**
     * Element the map is mounted into. Defaults to `data-elem="map-container"`.
     * Override to choose another element, or return a `MapUIShell` to use it as is.
     *
     * @throws Error if the template has no `map-container` element
     */
    mapHost(): HTMLElement {
        const container = this.elems['map-container'];
        if (!container) {
            throw new Error(
                'Map container not found in Application. ' +
                    'Verify that your Application template includes an element with data-elem="map-container", or override mapHost().'
            );
        }
        return container;
    }

    /**
     * Initializes the application: stores the map and mounts it into `mapHost()`.
     * The map creates its own `MapUIShell` there; reach it through `app.map.shell`.
     * Subclasses should call `super.initialize(map)` first, then add their own logic.
     * Call it explicitly after the component is connected. Calling it again
     * releases the previous map first.
     *
     * @param map - The LibMap instance to display
     */
    initialize(map: LibMap) {
        const host = this.mapHost();
        this.#map?.unmount();
        this.#map = map;
        map.mount(host);
    }

    /**
     * Returns the HTML template for the application layout.
     * The map is mounted into the `map-container` element.
     *
     * @returns HTML string
     */
    html() {
        return `
                <div class='${css.content}'>
                 <div class='${css.map}' data-elem="map-container"></div>
                </div>
        `;
    }
}

customElements.define(GISApplication.tagName, GISApplication);

export { GISApplication };
export type { AppWidgetsRecord };
