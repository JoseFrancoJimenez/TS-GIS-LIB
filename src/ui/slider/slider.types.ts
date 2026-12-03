import type { ElemsRecord } from '@/components';

/** One of the two thumbs of the slider. */
type SliderBound = 'lower' | 'upper';

/** Which thumbs the slider has: only the upper one, only the lower one, or both. */
type SliderThumbs = 'upper' | 'lower' | 'both';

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

export type {
    SliderBound,
    SliderThumbs,
    SliderValueChangeDetail,
    SliderElements,
};
