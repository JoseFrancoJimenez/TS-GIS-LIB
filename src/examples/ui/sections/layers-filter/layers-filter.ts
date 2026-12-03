import '../../shared/demo.css';
import '../../shared/layout.css';
import './layers-filter.css';
import { ITEMS } from './layers-filter.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { LayersFilter } from '@/widgets/layersFilter';
import type {
    LayersFilterChangeDetail,
    LayersFilterItemChangeDetail,
} from '@/widgets/layersFilter';

interface LayersFilterExampleElements extends ElemsRecord {
    filter: LayersFilter;
    set: Button;
    toggle: Button;
    said: HTMLElement;
}

/**
 * A filter of three things, and what the page does with it. The filter and the
 * buttons are in the markup; the items are set in `afterRender()`.
 */
class LayersFilterExample extends WebComponent<LayersFilterExampleElements> {
    static readonly tagName: string = 'layers-filter-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'layers-filter-example',
    ];
    static readonly title: string = 'Layers filter';
    static readonly sourcePath: string =
        'src/widgets/layersFilter/layers-filter.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/layers-filter/layers-filter.ts';
    static readonly description: string =
        'Picks a thing, sets a range of its number on a slider (or in the two number fields) and applies it. The things that are filtered are listed under it, each with a × that takes its filter off. It knows nothing about what is filtered: the page gives it the items, and does what it says when the user applies or removes a filter (`filterchange`). The first two items have a unit and colours on the track. Earthquakes filters by a range (two thumbs), Fires by an upper limit (one thumb: up to it) and Storms by a lower limit (one thumb: from it). The buttons under the filter are the page: one sets a filter as if it came from somewhere else (the filter shows it, and says nothing), the other turns Storms off, so there is nothing to filter, which the line under them says. The last line is what the filter told the page.';

    #stormsOff = false;

    afterRender(): void {
        const { filter, set, toggle } = this.elems;

        filter.items = ITEMS;

        filter.addEventListener('filterchange', this.#onFilterChange);
        filter.addEventListener('itemchange', this.#onItemChange);
        set.addEventListener('click', this.#onSetClick);
        toggle.addEventListener('click', this.#onToggleClick);
    }

    html(): string {
        const { tagName: filter } = LayersFilter;
        const { tagName: button } = Button;

        return `
            <div class="demo layers-filter-demo">
                <${filter} data-elem="filter">
                    <!-- Whatever the page puts here goes under the controls.
                         A child with slot="notice" goes between the field and
                         the controls instead. -->
                    <small>Set the range, then press Apply.</small>
                </${filter}>

                <!-- The page can set a filter, or turn an item off. It is not up
                     to the user, so the filter says nothing of it. -->
                <div class="row">
                    <${button} text="Filter Earthquakes to 4 - 6" data-elem="set"></${button}>
                    <${button} text="Turn Storms off or on" data-elem="toggle"></${button}>
                </div>
                <small data-elem="said">The filter has said nothing yet.</small>
            </div>
        `;
    }

    #onFilterChange = (event: Event): void => {
        const { id, filter } = (event as CustomEvent<LayersFilterChangeDetail>)
            .detail;

        this.#say(
            filter
                ? `filterchange: ${id} from ${filter.lower} to ${filter.upper}`
                : `filterchange: ${id} without filter`
        );
    };

    #onItemChange = (event: Event): void => {
        const { id } = (event as CustomEvent<LayersFilterItemChangeDetail>)
            .detail;

        this.#say(`itemchange: ${id}`);
    };

    #onSetClick = (): void => {
        const { filter } = this.elems;

        filter.setFilter('earthquakes', { lower: 4, upper: 6 });
        this.#say('The page set the filter of earthquakes (no event).');
    };

    #onToggleClick = (): void => {
        const { filter } = this.elems;

        this.#stormsOff = !this.#stormsOff;
        filter.setDisabled('storms', this.#stormsOff);
        this.#say(`The page turned Storms ${this.#stormsOff ? 'off' : 'on'}.`);
    };

    #say(text: string): void {
        this.elems.said.textContent = text;
    }
}

customElements.define(LayersFilterExample.tagName, LayersFilterExample);

export { LayersFilterExample };
