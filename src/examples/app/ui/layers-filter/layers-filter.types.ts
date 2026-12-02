import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { Filter } from '@/widgets/filter';

interface LayersFilterElements extends ElemsRecord {
    /** The filter of the library: the field, the slider, the buttons and the list. */
    filter: Filter;
    /** What the app adds: the notice of a layer that is hidden, and its button. */
    notice: HTMLElement;
    openToc: Button;
}

export type { LayersFilterElements };
