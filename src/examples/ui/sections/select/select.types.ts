import type { ElemsRecord } from '@/components';
import type { Select } from '@/ui/select';
import type { Button } from '@/ui/buttons';

/** What the page knows of a layer. */
interface Layer {
    name: string;
    type: string;
}

interface SelectFlippingExampleElements extends ElemsRecord {
    select: Select<string>;
}

interface SelectKnownExampleElements extends ElemsRecord {
    select: Select<string>;
    note: HTMLElement;
}

interface SelectLayersExampleElements extends ElemsRecord {
    select: Select<Layer>;
    add: Button;
    remove: Button;
    note: HTMLElement;
}

export type {
    Layer,
    SelectFlippingExampleElements,
    SelectKnownExampleElements,
    SelectLayersExampleElements,
};
