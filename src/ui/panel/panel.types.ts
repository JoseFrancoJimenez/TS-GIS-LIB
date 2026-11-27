import type { ElemsRecord } from '@/components';

/** Payload of the `openchange` event. */
type PanelOpenChangeDetail = { open: boolean };

/**
 * DOM elements managed by the Panel component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface PanelElements extends ElemsRecord {
    body: HTMLElement;
    label: HTMLElement;
    actions: HTMLElement;
    close: HTMLElement;
    content: HTMLElement;
}

export type { PanelOpenChangeDetail, PanelElements };
