import './map-shell.css';
import * as MapConstants from './map-shell.constants';
import type { MapUIShellElements, MapPosition } from './map-shell.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

const css = MapConstants.CSS_CLASSES;

/**
 * Custom element that provides the map canvas container and overlay corners.
 * A `LibMap` renders into `mapContainer` through `LibMap.mount()`.
 */
class MapUIShell extends WebComponent<MapUIShellElements> {
    static readonly tagName: string = MapConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /**
     * Element the map canvas renders into.
     *
     * @throws Error if the shell has not rendered yet (not connected to the DOM)
     */
    get mapContainer(): HTMLElement {
        return this.elems.map;
    }

    /**
     * Appends an overlay element into the corner container selected by the
     * given position (`manual` by default). Before the shell has rendered, it
     * is added on render.
     *
     * Children declared in HTML go to the corner named by their `slot`
     * attribute (`<div slot="topLeft">`). Without `slot` they go to `manual`,
     * the default slot.
     */
    override addContent(
        content: HTMLElement,
        position: MapPosition = 'manual'
    ): void {
        super.addContent(content, position === 'manual' ? '' : position);
    }

    /**
     * Returns the internal markup used to host the map canvas and overlay containers.
     */
    html(): string {
        return `
            <div class="${css.mapContainer}" data-elem="map"></div>
            <div class="${css.mapContent}">
                <div class="${css.mapCorner} top-left" data-elem="topLeft" data-slot="topLeft"></div>
                <div class="${css.mapCorner} top-right" data-elem="topRight" data-slot="topRight"></div>
                <div class="${css.mapCorner} bottom-left" data-elem="bottomLeft" data-slot="bottomLeft"></div>
                <div class="${css.mapCorner} bottom-right" data-elem="bottomRight" data-slot="bottomRight"></div>                
                <div class="${css.mapCorner} manual" data-elem="manual" data-slot></div>
            </div>
        `;
    }
}

/** Registers the map component as a custom element. */
customElements.define(MapUIShell.tagName, MapUIShell);

export { MapUIShell };
