import type { ElemsRecord } from '@/components';

/** Payload of the `valuechange` event: the item the user picked. */
type SelectValueChangeDetail<T> = { value: T };

/**
 * DOM elements managed by the Select component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface SelectElements extends ElemsRecord {
    field: HTMLElement;
    input: HTMLInputElement;
}

export type { SelectValueChangeDetail, SelectElements };
