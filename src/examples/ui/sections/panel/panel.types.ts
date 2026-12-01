import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { Panel } from '@/ui/panel';

interface PanelExampleElements extends ElemsRecord {
    layersButton: Button;
    legendButton: Button;
    stage: HTMLElement;
    layers: Panel;
    legend: Panel;
}

export type { PanelExampleElements };
