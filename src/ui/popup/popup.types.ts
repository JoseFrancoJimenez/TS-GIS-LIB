import type { ElemsRecord } from '@/components';
import type { Panel } from '@/ui/panel/panel';

/** Payload of the `openchange` event. */
type PopupOpenChangeDetail = { open: boolean };

/**
 * DOM elements managed by the Popup component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface PopupElements extends ElemsRecord {
    panel: Panel;
}

export type { PopupOpenChangeDetail, PopupElements };
