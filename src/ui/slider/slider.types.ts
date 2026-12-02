import type { ElemsRecord } from '@/components';

/** One of the two thumbs of the slider. */
type SliderBound = 'lower' | 'upper';

/** Payload of the `valuechange` event: where the thumbs are now. */
type SliderValueChangeDetail = { lower: number; upper: number };

/**
 * DOM elements managed by the Slider component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface SliderElements extends ElemsRecord {
    rail: HTMLElement;
    lowerRange: HTMLInputElement;
    upperRange: HTMLInputElement;
}

export type { SliderBound, SliderValueChangeDetail, SliderElements };
