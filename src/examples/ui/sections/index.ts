import { buttonSection } from './button';
import { dragButtonSection } from './drag-button';
import { eventLogSection } from './event-log';
import { loadingIndicatorSection } from './loading-indicator';
import { panelSection } from './panel';
import { pillSection } from './pill';
import { popupSection } from './popup';
import { shadowButtonSection } from './shadow-button';
import { switchSection } from './switch';
import { toggleButtonSection } from './toggle-button';
import { toolbarSection } from './toolbar';
import { toolboxSection } from './toolbox';
import { toolboxSizesSection } from './toolbox-sizes';
import type { ExampleSection } from './section.types';

/** The sections of the page, in the order they are shown. */
export const SECTIONS: ExampleSection[] = [
    buttonSection,
    shadowButtonSection,
    toggleButtonSection,
    dragButtonSection,
    switchSection,
    panelSection,
    pillSection,
    loadingIndicatorSection,
    popupSection,
    toolbarSection,
    toolboxSection,
    toolboxSizesSection,
    eventLogSection,
];

export type { ExampleSection };
