import type { ElemsRecord } from '@/components';
import type { Pill } from '@/ui/pill';

interface LayerLoadErrorsElements extends ElemsRecord {
    pill: Pill;
    list: HTMLUListElement;
    status: HTMLElement;
}

export type { LayerLoadErrorsElements };
