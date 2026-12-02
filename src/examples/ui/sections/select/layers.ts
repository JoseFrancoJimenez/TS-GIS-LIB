import '../../shared/demo.css';
import '../../shared/layout.css';
import { seeFiles } from '../../shared';
import { LAYERS, SPARE_LAYERS } from './select.constants';
import type { Layer } from './select.types';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Select } from '@/ui/combobox';
import type { SelectValueChangeDetail } from '@/ui/combobox';

interface SelectLayersExampleElements extends ElemsRecord {
    select: Select<Layer>;
    add: Button;
    remove: Button;
    note: HTMLElement;
}

/**
 * Objects that the page adds and removes. The select does not know what a layer
 * is: `itemLabel` is the text of one (what the field shows) and `renderItem` is
 * how the list draws it. The select and the buttons are in the markup; the items
 * and how they are drawn are set in `afterRender()`.
 */
class SelectLayersExample extends WebComponent<SelectLayersExampleElements> {
    static readonly tagName: string = 'select-layers-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'select-layers-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/select/layers.ts';

    /**
     * The page adds items one at a time, and removes the one that is picked. A
     * removed layer goes back to the spare ones, at the end, so it can be added
     * again.
     */
    #spare: Layer[] = [...SPARE_LAYERS];

    afterRender(): void {
        const { select, add, remove } = this.elems;

        select.itemLabel = (layer) => layer.name;
        select.renderItem = this.#renderItem;
        select.items = LAYERS;

        add.addEventListener('click', this.#onAddClick);
        remove.addEventListener('click', this.#onRemoveClick);
        select.addEventListener('valuechange', this.#onValueChange);
    }

    html(): string {
        const { tagName: select } = Select;
        const { tagName: button } = Button;

        return `
            ${seeFiles(SelectLayersExample.examplePath)}
            <div class="demo">
                <${select} label="Layer" placeholder="Choose a layer" data-elem="select"></${select}>
                <div class="row">
                    <${button} text="Add a layer" data-elem="add"></${button}>
                    <${button} text="Remove the picked one" disabled data-elem="remove"></${button}>
                </div>
                <small data-elem="note">Nothing picked yet.</small>
            </div>
        `;
    }

    /**
     * Removing the picked item leaves the select with no value, without a
     * `valuechange`: the page did it, so the page updates what depends on it.
     */
    #syncButtons(): void {
        const { select, add, remove } = this.elems;

        add.disabled = this.#spare.length === 0;
        remove.disabled = select.value === undefined;
    }

    #renderItem = (layer: Layer): HTMLElement => {
        const row = document.createElement('span');
        row.textContent = layer.name;

        const type = document.createElement('small');
        type.className = 'demo-detail';
        type.textContent = ` · ${layer.type}`;

        row.append(type);
        return row;
    };

    #onAddClick = (): void => {
        const next = this.#spare.shift();
        if (next) this.elems.select.addItem(next);
        this.#syncButtons();
    };

    #onRemoveClick = (): void => {
        const { select } = this.elems;

        const picked = select.value;
        if (picked) {
            select.removeItem(picked);
            this.#spare.push(picked);
        }
        this.#syncButtons();
    };

    #onValueChange = (event: Event): void => {
        const { value } = (event as CustomEvent<SelectValueChangeDetail<Layer>>)
            .detail;
        this.elems.note.textContent = `valuechange: ${value.name}`;
        this.#syncButtons();
    };
}

customElements.define(SelectLayersExample.tagName, SelectLayersExample);

export { SelectLayersExample };
