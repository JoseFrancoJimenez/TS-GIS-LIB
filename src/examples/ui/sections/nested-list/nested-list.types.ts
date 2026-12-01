import type { ElemsRecord } from '@/components';
import type { NestedList } from '@/ui/nestedList';
import type { Button } from '@/ui/buttons';

interface NestedListFlatExampleElements extends ElemsRecord {
    list: NestedList;
}

interface NestedListGroupedExampleElements extends ElemsRecord {
    list: NestedList;
    expandAll: Button;
    collapseAll: Button;
    moveMetro: Button;
    moveRivers: Button;
    restore: Button;
    note: HTMLElement;
}

export type { NestedListFlatExampleElements, NestedListGroupedExampleElements };
