import { ButtonExample } from './button/button';
import { DragButtonExample } from './drag-button/drag-button';
import { DropdownExample } from './dropdown/dropdown';
import { EventLogExample } from './event-log/event-log';
import { LoadingIndicatorExample } from './loading-indicator/loading-indicator';
import { NestedListExample } from './nested-list/nested-list';
import { PanelExample } from './panel/panel';
import { PillExample } from './pill/pill';
import { PopupExample } from './popup/popup';
import { SelectExample } from './select/select';
import { SwitchExample } from './switch/switch';
import { TocExample } from './toc/toc';
import { ToggleButtonExample } from './toggle-button/toggle-button';
import { ToolbarExample } from './toolbar/toolbar';
import { ToolboxExample } from './toolbox/toolbox';
import { TypeaheadExample } from './typeahead/typeahead';
import type { ExampleComponent } from './section.types';

/**
 * The examples of the page, in the order they are shown. Each one is a web
 * component: the page puts its tag in the markup, as the application puts the
 * map shell.
 */
const SECTIONS: ExampleComponent[] = [
    ButtonExample,
    ToggleButtonExample,
    DragButtonExample,
    SwitchExample,
    PanelExample,
    PillExample,
    LoadingIndicatorExample,
    PopupExample,
    DropdownExample,
    SelectExample,
    TypeaheadExample,
    NestedListExample,
    TocExample,
    ToolbarExample,
    ToolboxExample,
    EventLogExample,
];

export { SECTIONS };
export type { ExampleComponent };
