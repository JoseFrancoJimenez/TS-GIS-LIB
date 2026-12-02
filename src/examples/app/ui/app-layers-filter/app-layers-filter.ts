import './app-layers-filter.css';
import { ICONS, TEXTS, TOC_REQUEST_EVENT } from './app-layers-filter.constants';
import { AppState } from '../../state';
import type { FilterParams, LayerParams, State } from '../../state';
import type { LayerConfig, VectorLayerConfig } from '../../config';
import type { AppLayersFilterElements } from './app-layers-filter.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import { Button } from '@/ui/buttons';
import { LayersFilter } from '@/widgets/layersFilter';
import type {
    LayersFilterChangeDetail,
    LayersFilterItem,
} from '@/widgets/layersFilter';

const isPoints = (layer: LayerConfig): layer is VectorLayerConfig =>
    layer.type === 'vector';

/** What the filter of the library needs of a layer of points: the range of its number and its colours. */
const toItem = ({
    id,
    label,
    variable,
}: VectorLayerConfig): LayersFilterItem => ({
    id,
    label,
    min: variable.min,
    max: variable.max,
    step: variable.step,
    unit: variable.unit,
    colors: variable.colors,
});

/**
 * The filter of the layers of points of the app: a `LayersFilter` of the
 * library that tells the state, and a notice. The user picks a layer, sets a
 * range on a slider (of the number the layer is drawn by) and presses Apply, and
 * the points of that layer with a number outside the range are hidden. It does
 * not touch the map: it tells the state (`updateFilter()`) and whoever draws the
 * layers does what it says. How each layer is filtered is in the state, so the
 * filter shows what is there (the filters that were applied before it was made,
 * or by anything else) and follows it.
 *
 * What the `LayersFilter` does (the field, the slider and the numbers, Apply and
 * Reset, the list of the layers that are filtered, each with a button to remove
 * its filter) is its own: see it. What this adds:
 * - The table of contents is the only control of what is visible: picking a
 *   layer does not turn it on. A layer that is hidden can be picked, but there is
 *   nothing to filter: a notice asks for it to be turned on in the table of
 *   contents, and the slider and the buttons are off until it is (and off again if
 *   it is turned off). The filters that were applied stay as they are.
 * - `showLayer(id)` picks a layer, as if the user had: the page does it to show
 *   the filter of a layer.
 * - `tocrequest` event (bubbles): the user pressed the button of the notice, which
 *   asks to see the table of contents. The filter does not know where the table
 *   of contents is: the page opens it.
 *
 * It follows the state while it is in the page: it shows what the state says
 * when it is connected, and stops listening when it leaves. The state is the one
 * of the app (`AppState`) unless the page gives another, before the filter is in
 * the page. The layers have to be in it (`initializeLayers()`) already. It is
 * only for this app, so it is not in the library.
 */
class AppLayersFilter extends WebComponent<AppLayersFilterElements> {
    static readonly tagName: string = 'app-layers-filter';
    static readonly rootClass: RootClasses = 'app-layers-filter';

    /** The state it shows and tells. Set it before the filter is in the page. */
    state: State = AppState;

    #subscriptions: Subscription[] = [];
    #layers: VectorLayerConfig[] = [];

    /** Offers the layers of points of the state, and follows the state. None is picked yet. */
    override connectedCallback(): void {
        const connectedBefore = this.rendered;

        this.#layers = [...this.state.getLayers().values()].filter(isPoints);
        super.connectedCallback();

        // Connected again, the layers are new objects and nothing is picked.
        if (connectedBefore) {
            this.elems.filter.items = this.#layers.map(toItem);
            this.elems.filter.pick(null);
            this.#showState();
        }

        this.#subscriptions = [
            this.state.on(
                'layerVisibilityChanged',
                this.#onLayerVisibilityChanged
            ),
            this.state.on('filterChanged', this.#onFilterChanged),
        ];
    }

    /** It has no use for what the state says once it is out of the page. */
    disconnectedCallback(): void {
        this.#subscriptions.forEach((subscription) => subscription.remove());
        this.#subscriptions = [];
    }

    /** Picks a layer, as the user does, to show its filter. It ignores a layer that is not one of points. */
    showLayer(layerId: string): void {
        this.whenRendered(() => {
            this.elems.filter.pick(layerId);
            this.#syncNotice();
        });
    }

    /**
     * Offers the layers and shows the state, then wires the filter and the
     * button of the notice. The layers go first: a layer picked before the
     * filter was in the page (`showLayer()`) is picked right after this.
     */
    afterRender(): void {
        const { filter, openToc } = this.elems;

        filter.items = this.#layers.map(toItem);
        this.#showState();

        filter.addEventListener('filterchange', this.#onFilterChange);
        filter.addEventListener('itemchange', this.#onItemChange);
        openToc.addEventListener('click', this.#onOpenTocClick);
    }

    html(): string {
        const { tagName: filter } = LayersFilter;
        const { tagName: button } = Button;

        return `
            <${filter} data-elem="filter">
                <div class="app-layers-filter__notice" slot="notice" data-elem="notice">
                    <p role="status">${TEXTS.hiddenNotice}</p>
                    <${button} class="app-layers-filter__open-toc" icon="${ICONS.toc}" title="${TEXTS.openToc}" data-elem="openToc"></${button}>
                </div>

                <details class="app-layers-filter__details">
                    <summary>${TEXTS.details}</summary>
                    <ul>
                        ${TEXTS.help.map((line) => `<li>${line}</li>`).join('')}
                    </ul>
                </details>
            </${filter}>
        `;
    }

    /** What the state says: how each layer is filtered, and which layers cannot be filtered because they are hidden. */
    #showState(): void {
        const { filter } = this.elems;

        for (const layer of this.#layers) {
            filter.setFilter(layer.id, null);
            filter.setDisabled(layer.id, this.#isHidden(layer.id));
        }
        for (const [layerId, range] of this.state.getFilters()) {
            filter.setFilter(layerId, range);
        }
        this.#syncNotice();
    }

    #isHidden(layerId: string): boolean {
        return this.state.getLayer(layerId).visible === false;
    }

    /**
     * A layer that is hidden has nothing to filter: the notice says what to do
     * (the filter has its slider and its buttons off), until the layer is on.
     */
    #syncNotice(): void {
        const { filter, notice } = this.elems;
        const { picked } = filter;

        notice.hidden = picked === null || !this.#isHidden(picked);
    }

    /** The user applied a filter, or removed one: the state is told. */
    #onFilterChange = (event: Event): void => {
        const { id, filter } = (event as CustomEvent<LayersFilterChangeDetail>)
            .detail;

        this.state.updateFilter({ layerId: id, filter });
    };

    /** The user picked a layer: the notice is for it. */
    #onItemChange = (): void => {
        this.#syncNotice();
    };

    /** A layer was turned on or off, in the table of contents or anywhere else. */
    #onLayerVisibilityChanged = ({ layerId }: LayerParams): void => {
        if (!this.rendered) return;

        this.elems.filter.setDisabled(layerId, this.#isHidden(layerId));
        this.#syncNotice();
    };

    /** A layer was filtered, or its filter was taken off, by this filter or by anything else. */
    #onFilterChanged = ({ layerId, filter }: FilterParams): void => {
        if (!this.rendered) return;

        this.elems.filter.setFilter(layerId, filter);
    };

    /** The user asked, in the notice, to see the table of contents. */
    #onOpenTocClick = (): void => {
        this.dispatchEvent(
            new CustomEvent(TOC_REQUEST_EVENT, { bubbles: true })
        );
    };
}

customElements.define(AppLayersFilter.tagName, AppLayersFilter);

export { AppLayersFilter };
