import type {
    AreaOfInterest,
    LayerLoadErrors,
    AppLayersFilter,
    LayersLegend,
    LayersToc,
} from './ui';
import type { AppWidgetsRecord } from '@/components';
import type { Popup } from '@/ui/popup';
import type { HomeButton } from '@/widgets/homeButton';
import type { GeoNamesPlace } from './geonames';
import type { LocationSearch } from '@/widgets/locationSearch';

/** The elements of the template that the application works with. */
interface ExampleWidgets extends AppWidgetsRecord {
    clickPopup: Popup;
    clickBody: HTMLElement;
    /** The pill of the layers that did not load. */
    layerLoadErrors: LayerLoadErrors;
    /** The tools of the toolbars: `initialize()` hands them to the builder. */
    home: HomeButton;
    search: LocationSearch<GeoNamesPlace>;
    aoi: AreaOfInterest;
    toc: LayersToc;
    filter: AppLayersFilter;
    legend: LayersLegend;
}

export type { ExampleWidgets };
