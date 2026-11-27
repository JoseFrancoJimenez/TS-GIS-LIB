import type { ElemsRecord } from '@/components';

type SwitchLabelPosition = 'start' | 'end';

/**
 * DOM elements managed by the Switch component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface SwitchElements extends ElemsRecord {
    control: HTMLInputElement;
    label: HTMLElement;
}

export type { SwitchLabelPosition, SwitchElements };
