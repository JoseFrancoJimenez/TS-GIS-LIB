import '../../shared/layout.css';
import '../../shared/pair.css';
import './select.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Select } from '@/ui/select';
import type { SelectValueChangeDetail } from '@/ui/select';

interface Layer {
    name: string;
    type: string;
}

interface SelectExampleElements extends ElemsRecord {
    known: Select<string>;
    knownNote: HTMLElement;
    layers: Select<Layer>;
    add: Button;
    remove: Button;
    layersNote: HTMLElement;
    flipping: Select<string>;
}

/**
 * Three selects: known items, grouped, with a disabled one; objects that the
 * page adds and removes, drawn by the page; and one whose list opens above it
 * when there is no room under it. The selects are in the markup, with their
 * attributes; the items and how they are drawn are set in `afterRender()`.
 */
class SelectExample extends WebComponent<SelectExampleElements> {
    static readonly tagName: string = 'select-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Select';
    static readonly sourcePath: string = 'src/ui/select/select.ts';
    static readonly description: string =
        'A field that shows the item that was picked and opens the list of the items there are. It is a text field that cannot be typed in, with a dropdown under it: it knows its items and does not filter them. Click it, or use the arrow keys, Enter or Space, to open it; the arrows move, Enter or a click pick, Escape closes. The first one has a value from the start, two headings, drawn with an icon, that group the items (text that cannot be selected, which the keys skip) and a disabled item (dimmed: the keys stop on it, but it cannot be picked). In the second the page adds and removes items (a removed one goes back to the layers it can add), and says how the list draws each one. The select tells the page when the user picks another item, but not when the page itself changes the value or the items. The list is under the field, even if it does not fit there; with the flip attribute (or property), as in the third one, when there is no room under the field for the list and there is above it, it opens above it (scroll the page until the field is near the bottom of the window to see it).';

    /**
     * The page adds items one at a time, and removes the one that is picked. A
     * removed layer goes back to the spare ones, at the end, so it can be added
     * again.
     */
    #spare: Layer[] = [
        { name: 'Buildings', type: 'Polygon' },
        { name: 'Airports', type: 'Point' },
        { name: 'Power lines', type: 'Line' },
    ];

    /** Gives each select its items, and listens to what the user does. */
    afterRender(): void {
        this.#setUpKnown();
        this.#setUpLayers();
        this.#setUpFlipping();
    }

    html(): string {
        const { tagName: select } = Select;
        const { tagName: button } = Button;

        return `
            <div class="pair">
                <div>
                    <small>Known items, grouped, with a disabled one.</small>
                    <div class="select-demo">
                        <${select} label="Layer" placeholder="Choose a layer" data-elem="known"></${select}>
                        <small data-elem="knownNote">The page set Rivers: nothing was dispatched.</small>
                    </div>
                </div>

                <div>
                    <small>Items added and removed, drawn by the page.</small>
                    <div class="select-demo">
                        <${select} label="Layer" placeholder="Choose a layer" data-elem="layers"></${select}>
                        <div class="row">
                            <${button} text="Add a layer" data-elem="add"></${button}>
                            <${button} text="Remove the picked one" disabled data-elem="remove"></${button}>
                        </div>
                        <small data-elem="layersNote">Nothing picked yet.</small>
                    </div>
                </div>
            </div>

            <div class="pair">
                <div>
                    <small>Above the field when there is no room under it: flip is on.</small>
                    <div class="select-demo">
                        <!-- \`flip\` is off by default: the list is under the field,
                             whatever room there is. On (the \`flip\` attribute or
                             property), with no room under the field and room above
                             it, the list opens above it. -->
                        <${select} label="Layer" placeholder="Choose a layer" flip data-elem="flipping"></${select}>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Items the page already has, strings. `value` is the picked item and has
     * to be one of the items.
     */
    #setUpKnown(): void {
        const { known, knownNote } = this.elems;

        known.items = [
            'Transport',
            'Roads',
            'Railways',
            'Airports',
            'Water',
            'Rivers',
            'Lakes',
        ];
        // The headings are not options, only text: they cannot be selected, and
        // the keys skip them. Each one heads a group: the items after it, up to
        // the next heading, are grouped under it for a screen reader.
        known.isItemSelectable = (item) =>
            item !== 'Transport' && item !== 'Water';
        // Railways is disabled: it is in the list, dimmed, and the keys stop on
        // it so that a screen reader user finds it, but it cannot be picked.
        known.isItemDisabled = (layer) => layer === 'Railways';
        // The page draws the headings with an icon; the other items are text.
        // (The field shows the text of the value, with `itemLabel`.)
        const headingIcons: Record<string, string> = {
            Transport: 'fa-truck',
            Water: 'fa-droplet',
        };
        known.renderItem = (item) => {
            const headingIcon = headingIcons[item];
            if (!headingIcon) return item;

            const title = document.createElement('span');

            const icon = document.createElement('i');
            icon.className = `fa-solid ${headingIcon}`;
            icon.setAttribute('aria-hidden', 'true');
            icon.style.marginRight = '0.5rem';

            title.append(icon, item);
            return title;
        };
        known.value = 'Rivers';

        // `valuechange` is for what the user does: the value set above did not
        // dispatch it.
        known.addEventListener('valuechange', (event) => {
            const { value } = (
                event as CustomEvent<SelectValueChangeDetail<string>>
            ).detail;
            knownNote.textContent = `valuechange: ${value}`;
        });
    }

    /**
     * Objects. The select does not know what a layer is: `itemLabel` is the
     * text of one (what the field shows) and `renderItem` is how the list draws
     * it, as in the dropdown.
     */
    #setUpLayers(): void {
        const { layers, add, remove, layersNote } = this.elems;

        layers.itemLabel = (layer) => layer.name;
        layers.renderItem = (layer) => {
            const row = document.createElement('span');
            row.textContent = layer.name;

            const type = document.createElement('small');
            type.textContent = ` · ${layer.type}`;
            type.style.opacity = '0.7';

            row.append(type);
            return row;
        };
        layers.items = [
            { name: 'Roads', type: 'Line' },
            { name: 'Rivers', type: 'Line' },
        ];

        add.addEventListener('click', this.#onAddClick);
        remove.addEventListener('click', this.#onRemoveClick);
        layers.addEventListener('valuechange', (event) => {
            const { value } = (
                event as CustomEvent<SelectValueChangeDetail<Layer>>
            ).detail;
            layersNote.textContent = `valuechange: ${value.name}`;
            this.#syncButtons();
        });
    }

    #setUpFlipping(): void {
        this.elems.flipping.items = [
            'Roads',
            'Rivers',
            'Buildings',
            'Parks',
            'Railways',
            'Power lines',
            'Airports',
            'Coastline',
            'Borders',
        ];
    }

    /**
     * Removing the picked item leaves the select with no value, without a
     * `valuechange`: the page did it, so the page updates what depends on it.
     */
    #syncButtons(): void {
        const { layers, add, remove } = this.elems;

        add.disabled = this.#spare.length === 0;
        remove.disabled = layers.value === undefined;
    }

    #onAddClick = (): void => {
        const next = this.#spare.shift();
        if (next) this.elems.layers.addItem(next);
        this.#syncButtons();
    };

    #onRemoveClick = (): void => {
        const { layers } = this.elems;

        const picked = layers.value;
        if (picked) {
            layers.removeItem(picked);
            this.#spare.push(picked);
        }
        this.#syncButtons();
    };
}

customElements.define(SelectExample.tagName, SelectExample);

export { SelectExample };
