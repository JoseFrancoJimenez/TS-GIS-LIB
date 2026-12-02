import type { ElemsRecord } from '@/components';
import type { Button, ToggleButton } from '@/ui/buttons';

interface AreaOfInterestElements extends ElemsRecord {
    /** The shapes the area can be drawn in, as radio buttons. */
    shapes: HTMLFieldSetElement;
    undo: Button;
    select: ToggleButton;
    remove: Button;
    apply: Button;
    clear: Button;
    /** Whether an area of interest is applied. */
    message: HTMLElement;
}

export type { AreaOfInterestElements };
