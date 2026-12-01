import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { Legend } from '@/widgets/legend';

interface LegendExampleElements extends ElemsRecord {
    legend: Legend;
    flip: Button;
    reverse: Button;
    order: HTMLElement;
}

export type { LegendExampleElements };
