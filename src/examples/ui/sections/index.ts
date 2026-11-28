import { buttonSection } from './button';
import { disclosureButtonSection } from './disclosure-button';
import { dragButtonSection } from './drag-button';
import { eventLogSection } from './event-log';
import { panelSection } from './panel';
import { popupSection } from './popup';
import { switchSection } from './switch';
import { toggleButtonSection } from './toggle-button';
import { toolbarSection } from './toolbar';
import { toolboxSection } from './toolbox';
import { toolboxSizesSection } from './toolbox-sizes';
import type { ExampleSection } from './section.types';

/** The sections of the page, in the order they are shown. */
export const SECTIONS: ExampleSection[] = [
    buttonSection,
    toggleButtonSection,
    disclosureButtonSection,
    dragButtonSection,
    switchSection,
    panelSection,
    popupSection,
    toolbarSection,
    toolboxSection,
    toolboxSizesSection,
    eventLogSection,
];

export type { ExampleSection };
