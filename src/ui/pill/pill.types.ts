import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';

/** Payload of the `expandedchange` event. */
type PillExpandedChangeDetail = { expanded: boolean };

/**
 * DOM elements managed by the Pill component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface PillElements extends ElemsRecord {
    content: HTMLElement;
    body: HTMLElement;
    collapse: Button;
    pill: Button;
}

export type { PillExpandedChangeDetail, PillElements };
