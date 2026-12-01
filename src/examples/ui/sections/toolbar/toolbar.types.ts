import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { MapUIShell } from '@/ui/mapShell';
import type { Panel } from '@/ui/panel';

interface ToolbarShellExampleElements extends ElemsRecord {
    shell: MapUIShell;
    layersButton: Button;
    legendButton: Button;
    searchButton: Button;
    layersPanel: Panel;
    legendPanel: Panel;
    searchPanel: Panel;
}

export type { ToolbarShellExampleElements };
