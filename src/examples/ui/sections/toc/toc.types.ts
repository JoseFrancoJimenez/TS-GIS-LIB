import type { ElemsRecord } from '@/components';
import type { Toc } from '@/widgets/toc';
import type { Button } from '@/ui/buttons';

interface TocFlatExampleElements extends ElemsRecord {
    toc: Toc;
}

interface TocGroupedExampleElements extends ElemsRecord {
    toc: Toc;
    visible: HTMLElement;
    order: HTMLElement;
    badge: HTMLElement;
    fail: Button;
    flip: Button;
    read: Button;
    state: HTMLElement;
}

export type { TocFlatExampleElements, TocGroupedExampleElements };
