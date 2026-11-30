import { buttonSection } from './button/button';
import { dragButtonSection } from './drag-button/drag-button';
import { dropdownSection } from './dropdown/dropdown';
import { eventLogSection } from './event-log/event-log';
import { loadingIndicatorSection } from './loading-indicator/loading-indicator';
import { nestedListSection } from './nested-list/nested-list';
import { panelSection } from './panel/panel';
import { pillSection } from './pill/pill';
import { popupSection } from './popup/popup';
import { selectSection } from './select/select';
import { shadowButtonSection } from './shadow-button/shadow-button';
import { switchSection } from './switch/switch';
import { tocSection } from './toc/toc';
import { toggleButtonSection } from './toggle-button/toggle-button';
import { toolbarSection } from './toolbar/toolbar';
import { toolboxSection } from './toolbox/toolbox';
import { typeaheadSection } from './typeahead/typeahead';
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
    dropdownSection,
    selectSection,
    typeaheadSection,
    nestedListSection,
    tocSection,
    toolbarSection,
    toolboxSection,
    eventLogSection,
];

export type { ExampleSection };
