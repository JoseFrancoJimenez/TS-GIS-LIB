import type { VectorLayerConfig } from '../../config';
import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { Select } from '@/ui/combobox';
import type { Slider } from '@/ui/slider';

interface LayersFilterElements extends ElemsRecord {
    select: Select<VectorLayerConfig>;
    notice: HTMLElement;
    openToc: Button;
    /** The slider and the buttons: what is off when the layer is hidden. */
    controls: HTMLFieldSetElement;
    slider: Slider;
    apply: Button;
    reset: Button;
    active: HTMLElement;
    list: HTMLUListElement;
}

export type { LayersFilterElements };
