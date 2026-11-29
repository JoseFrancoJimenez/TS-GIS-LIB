import type { ElemsRecord } from '@/components';

/**
 * DOM elements managed by the shadow button, inside its shadow root. There is
 * no `icon` element: the icon is an element of the page that the browser shows
 * in the `icon` slot.
 */
interface ShadowButtonElements extends ElemsRecord {
    control: HTMLButtonElement;
    label: HTMLElement;
}

export type { ShadowButtonElements };
