import type { ElemsRecord } from '@/components';

/**
 * DOM elements managed by the ZoomSlider component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface ZoomSliderElements extends ElemsRecord {
    input: HTMLInputElement;
}

export type { ZoomSliderElements };
