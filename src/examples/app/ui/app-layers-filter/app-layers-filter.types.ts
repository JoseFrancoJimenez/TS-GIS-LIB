import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { LayersFilter } from '@/widgets/layersFilter';

interface AppLayersFilterElements extends ElemsRecord {
    /** The filter of the library: the field, the slider, the buttons and the list. */
    filter: LayersFilter;
    /** What the app adds: the notice of a layer that is hidden, and its button. */
    notice: HTMLElement;
    openToc: Button;
}

export type { AppLayersFilterElements };
