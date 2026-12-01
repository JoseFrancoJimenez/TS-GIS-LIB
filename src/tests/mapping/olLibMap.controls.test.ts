// @vitest-environment jsdom
import ScaleLine from 'ol/control/ScaleLine.js';
import ZoomSlider from 'ol/control/ZoomSlider.js';
import { describe, expect, it } from 'vitest';
import * as MapDefaults from '@/components/mapping/map-defaults';
import { OlLibMap } from '@/components/mapping/openLayers/olLibMap';

/** A map that says which controls it has. */
class ProbeMap extends OlLibMap {
    controls(): unknown[] {
        return this.olMap.getControls().getArray();
    }

    /** The thumb of the zoom slider, which is in the viewport of the map. */
    thumb(): HTMLElement | null {
        return (
            this.olMap
                .getViewport()
                ?.querySelector<HTMLElement>('.ol-zoomslider-thumb') ?? null
        );
    }
}

const create = (): ProbeMap =>
    new ProbeMap({ center: [-106.3468, 56.1304], zoom: 4 });

const scaleLinesOf = (map: ProbeMap): ScaleLine[] =>
    map.controls().filter((control) => control instanceof ScaleLine);

const zoomSlidersOf = (map: ProbeMap): ZoomSlider[] =>
    map.controls().filter((control) => control instanceof ZoomSlider);

describe('OlLibMap controls', () => {
    describe('addScaleLine()', () => {
        it('puts a scale line on the map, in metric units', () => {
            const map = create();

            map.addScaleLine();

            const [scaleLine] = scaleLinesOf(map);
            expect(scaleLine).toBeDefined();
            expect(scaleLine.getUnits()).toBe('metric');
        });

        it('measures in the units it is told to', () => {
            const map = create();

            map.addScaleLine({
                units: 'nautical',
                minWidth: 80,
                maxWidth: 160,
            });

            expect(scaleLinesOf(map)[0].getUnits()).toBe('nautical');
        });

        it('takes the scale line off the map when the subscription is removed', () => {
            const map = create();
            const subscription = map.addScaleLine();

            subscription.remove();

            expect(scaleLinesOf(map)).toHaveLength(0);
        });
    });

    describe('addZoomSlider()', () => {
        it('puts a zoom slider on the map', () => {
            const map = create();

            map.addZoomSlider();

            expect(zoomSlidersOf(map)).toHaveLength(1);
            expect(map.thumb()).not.toBeNull();
        });

        it('names the thumb for assistive technology, with a default name', () => {
            const map = create();

            map.addZoomSlider();

            expect(map.thumb()?.getAttribute('aria-label')).toBe(
                MapDefaults.ZOOM_SLIDER_LABEL
            );
        });

        it('names the thumb as the app says', () => {
            const map = create();

            map.addZoomSlider({ label: 'Commande de zoom de la carte' });

            expect(map.thumb()?.getAttribute('aria-label')).toBe(
                'Commande de zoom de la carte'
            );
        });

        it('keeps the thumb out of the keyboard: the zoom buttons are what it uses', () => {
            const map = create();

            map.addZoomSlider();

            expect(map.thumb()?.tabIndex).toBe(-1);
        });

        it('takes the zoom slider off the map when the subscription is removed', () => {
            const map = create();
            const subscription = map.addZoomSlider();

            subscription.remove();

            expect(zoomSlidersOf(map)).toHaveLength(0);
            expect(map.thumb()).toBeNull();
        });
    });

    it('keeps the other control when one is taken off', () => {
        const map = create();
        const scaleLine = map.addScaleLine();
        map.addZoomSlider();

        scaleLine.remove();

        expect(scaleLinesOf(map)).toHaveLength(0);
        expect(zoomSlidersOf(map)).toHaveLength(1);
    });
});
