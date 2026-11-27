import type { ElemsRecord } from '@/components';

type ButtonIconPosition = 'start' | 'end';

/**
 * DOM elements managed by the Button component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface ButtonElements extends ElemsRecord {
    control: HTMLButtonElement;
    icon: HTMLElement;
    label: HTMLElement;
}

export type { ButtonIconPosition, ButtonElements };
