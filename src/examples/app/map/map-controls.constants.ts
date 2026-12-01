import type { ScaleLineOptions, ZoomSliderOptions } from '@/components/mapping';

/** The scale line: in metres and kilometres, between 100 and 200 pixels wide. */
const SCALE_LINE: ScaleLineOptions = {
    units: 'metric',
    minWidth: 100,
    maxWidth: 200,
};

/**
 * The zoom slider. The name it has for assistive technology is a text of the
 * app, so the app says it (the map has one of its own if it does not).
 */
const ZOOM_SLIDER: ZoomSliderOptions = {
    label: 'Map zoom control',
};

export { SCALE_LINE, ZOOM_SLIDER };
