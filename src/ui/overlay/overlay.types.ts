import type { ElemsRecord } from '@/components';

/** Payload of the `openchange` event. */
type OverlayOpenChangeDetail = { open: boolean };

/**
 * DOM elements managed by the Overlay component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface OverlayElements extends ElemsRecord {
    panel: HTMLElement;
    label: HTMLElement;
    close: HTMLElement;
    content: HTMLElement;
}

export type { OverlayOpenChangeDetail, OverlayElements };
