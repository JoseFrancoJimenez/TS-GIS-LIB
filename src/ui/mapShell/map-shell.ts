import './map-shell.css';
import * as MapConstants from './map-shell.constants';
import type { MapUIShellElements, MapPosition } from './map-shell.types';
import { MAP_POSITIONS } from './map-shell.types';
import { WebComponent } from '@/components';

const css = MapConstants.CSS_CLASSES;

/**
 * Custom element that provides the map canvas container and overlay corners.
 * A `LibMap` renders into `mapContainer` through `LibMap.mount()`.
 */
class MapUIShell extends WebComponent<MapUIShellElements> {
    static readonly tagName = MapConstants.tagName;
    #pendingOverlays: HTMLElement[] = [];

    /**
     * Element the map canvas renders into.
     *
     * @throws Error if the shell has not rendered yet (not connected to the DOM)
     */
    get mapContainer(): HTMLElement {
        return this.elems.map;
    }

    /**
     * Captures the light DOM children provided by callers (e.g. with
     * `map-position` attributes) before `render()` replaces them. Skipped on a
     * forced re-render: by then the original overlays already live inside the
     * corner containers from the previous render, not as direct children.
     */
    beforeRender(): void {
        if (this.rendered) return;
        this.#pendingOverlays = Array.from(this.children) as HTMLElement[];
    }

    /**
     * Adds the host class and distributes the captured overlay elements into
     * their corner containers.
     */
    afterRender(): void {
        this.classList.add(css.root);

        const overlays = this.#pendingOverlays;
        this.#pendingOverlays = [];
        overlays.forEach((element: HTMLElement) => {
            const attrPosition =
                element.getAttribute('map-position') ?? 'manual';
            const position = this.#validatePosition(attrPosition);
            this.addContent(element, position);
        });
    }

    /**
     * Appends an overlay element into the corner container selected by the given position.
     */
    addContent(content: HTMLElement, position: MapPosition): void {
        const corner = this.elems[position];
        corner.appendChild(content);
    }

    /**
     * Validates if the given value is a valid MapPosition.
     * Throws an error if the position is invalid.
     */
    #validatePosition(value: unknown): MapPosition {
        if (!MAP_POSITIONS.includes(value as MapPosition)) {
            throw new Error(
                `Invalid map position: ${value}. Must be one of: ${MAP_POSITIONS.join(', ')}`
            );
        }
        return value as MapPosition;
    }

    /**
     * Returns the internal markup used to host the map canvas and overlay containers.
     */
    html(): string {
        return `
            <div class="${css.mapContainer}" data-elem="map"></div>
            <div class="${css.mapContent}">
                <div class="${css.mapCorner} top-left" data-elem="topLeft"></div>
                <div class="${css.mapCorner} top-right" data-elem="topRight"></div>
                <div class="${css.mapCorner} bottom-left" data-elem="bottomLeft"></div>
                <div class="${css.mapCorner} bottom-right" data-elem="bottomRight"></div>                
                <div class="${css.mapCorner} manual" data-elem="manual"></div>
            </div>
        `;
    }
}

/** Registers the map component as a custom element. */
customElements.define(MapUIShell.tagName, MapUIShell);

export { MapUIShell };
