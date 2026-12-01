import type { ElemsRecord } from '@/components';
import type { Toolbox } from '@/ui/toolbox';

interface ToolboxMapToolsExampleElements extends ElemsRecord {
    left: Toolbox;
    right: Toolbox;
    homeNote: HTMLElement;
}

interface ToolboxSizesExampleElements extends ElemsRecord {
    toolbox: Toolbox;
}

export type { ToolboxMapToolsExampleElements, ToolboxSizesExampleElements };
