import type { ElemsRecord } from '@/components';
import type { BufferUnit } from '@/components/mapping';
import type { Button, ToggleButton } from '@/ui/buttons';
import type { Select } from '@/ui/select';

/** A distance unit the user can pick for a buffer: what it is called, and what the GIS tools call it. */
interface BufferUnitOption {
    id: BufferUnit;
    label: string;
}

interface GeometryToolsElements extends ElemsRecord {
    /** The three modes, which are toggles: drawing a point, drawing a polygon, selecting. */
    modes: HTMLElement;
    point: ToggleButton;
    polygon: ToggleButton;
    select: ToggleButton;
    undo: Button;
    cancel: Button;
    remove: Button;
    distance: HTMLInputElement;
    unit: Select<BufferUnitOption>;
    buffer: Button;
    merge: Button;
    clear: Button;
    /** What there is on the layer, and what is selected. */
    summary: HTMLElement;
    /** What the last thing the user asked for did. */
    message: HTMLElement;
}

export type { BufferUnitOption, GeometryToolsElements };
