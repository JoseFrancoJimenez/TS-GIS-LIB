import type { LayerLoadErrors } from './ui';
import type { AppWidgetsRecord } from '@/components';
import type { Popup } from '@/ui/popup';

/** The elements of the template that the application works with. */
interface ExampleWidgets extends AppWidgetsRecord {
    clickPopup: Popup;
    clickBody: HTMLElement;
    loadErrors: LayerLoadErrors;
}

export type { ExampleWidgets };
