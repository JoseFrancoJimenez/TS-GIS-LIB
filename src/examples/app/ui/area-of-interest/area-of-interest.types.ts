import type { ElemsRecord } from '@/components';
import type { BufferRequest } from '@/components/mapping';
import type { Button, ToggleButton } from '@/ui/buttons';

/** What a buffer distance can be measured in. */
type BufferUnit = BufferRequest['unit'];

/** A unit the user can pick, with the name it is shown by. */
type BufferUnitOption = { id: BufferUnit; label: string };

interface AreaOfInterestElements extends ElemsRecord {
    /** The shapes the area can be drawn in, as radio buttons. */
    shapes: HTMLFieldSetElement;
    undo: Button;
    select: ToggleButton;
    remove: Button;
    /** How far from a figure its buffer reaches (a number, more than zero). */
    distance: HTMLInputElement;
    /** What `distance` is measured in. */
    unit: HTMLSelectElement;
    /** Makes the selected figures the area around them. */
    bufferSelected: Button;
    apply: Button;
    clear: Button;
    /** Whether an area of interest is applied, or what went wrong with a buffer. */
    message: HTMLElement;
}

export type { AreaOfInterestElements, BufferUnit, BufferUnitOption };
