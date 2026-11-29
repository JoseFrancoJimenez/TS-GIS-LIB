import type { ElemsRecord } from '@/components';

/**
 * Where the icon goes in relation to the label: below it, above it, or at its
 * start or end (before or after it, in the direction of the text: left or right
 * in English). The first one is the default.
 */
const LOADING_INDICATOR_ICON_POSITIONS = [
    'bottom',
    'top',
    'start',
    'end',
] as const;

type LoadingIndicatorIconPosition =
    (typeof LOADING_INDICATOR_ICON_POSITIONS)[number];

/**
 * DOM elements managed by the LoadingIndicator component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface LoadingIndicatorElements extends ElemsRecord {
    card: HTMLElement;
    label: HTMLElement;
    icon: HTMLElement;
    status: HTMLElement;
}

export { LOADING_INDICATOR_ICON_POSITIONS };
export type { LoadingIndicatorIconPosition, LoadingIndicatorElements };
