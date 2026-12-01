import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { Slider } from '@/ui/slider';

interface SliderBasicExampleElements extends ElemsRecord {
    slider: Slider;
    set: Button;
    note: HTMLElement;
}

interface SliderGradientExampleElements extends ElemsRecord {
    slider: Slider;
    note: HTMLElement;
}

export type { SliderBasicExampleElements, SliderGradientExampleElements };
