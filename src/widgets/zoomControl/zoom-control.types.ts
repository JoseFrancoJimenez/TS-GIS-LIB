import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';

/**
 * DOM elements managed by the ZoomControl component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface ZoomControlElements extends ElemsRecord {
    zoomIn: Button;
    zoomOut: Button;
    slider: HTMLInputElement;
}

export type { ZoomControlElements };
