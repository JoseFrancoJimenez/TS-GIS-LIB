import { ButtonExample } from './button';
import { DragButtonExample } from './drag-button';
import { EventLogExample } from './event-log';
import { LayersFilterExample } from './layers-filter';
import { LegendExample } from './legend';
import { LoadingIndicatorExample } from './loading-indicator';
import { NestedListExample } from './nested-list';
import { PanelExample } from './panel';
import { PillExample } from './pill';
import { PopupExample } from './popup';
import { SelectExample } from './select';
import { SliderExample } from './slider';
import { SwitchExample } from './switch';
import { TocExample } from './toc';
import { ToggleButtonExample } from './toggle-button';
import { ToolbarExample } from './toolbar';
import { ToolboxExample } from './toolbox';
import { TypeaheadExample } from './typeahead';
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
    SliderExample,
    PanelExample,
    PillExample,
    LoadingIndicatorExample,
    PopupExample,
    SelectExample,
    TypeaheadExample,
    NestedListExample,
    TocExample,
    LegendExample,
    LayersFilterExample,
    ToolbarExample,
    ToolboxExample,
    EventLogExample,
];

export { SECTIONS };
export type { ExampleComponent };
