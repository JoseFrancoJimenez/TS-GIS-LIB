import '../../shared/layout.css';
import './select.css';
import { Button } from '@/ui/buttons';
import { Select } from '@/ui/select';
import type { SelectValueChangeDetail } from '@/ui/select';
import { captioned, pair } from '../../shared/pair';
import type { ExampleSection } from '../section.types';

interface Layer {
    name: string;
    type: string;
}

export const selectSection: ExampleSection = {
    id: 'select',
    title: 'Select',
    description:
        'A field that shows the item that was picked and opens the list of the items there are. It is a text field that cannot be typed in, with a dropdown under it: it knows its items and does not filter them. Click it, or use the arrow keys, Enter or Space, to open it; the arrows move, Enter or a click pick, Escape closes. The first one has a value from the start, two headings that group the items (text that cannot be selected) and a disabled item (dimmed, not to be picked); the keys skip both. In the second the page adds and removes items, and says how the list draws each one. The select tells the page when the user picks another item, but not when the page itself changes the value or the items.',
    render(container) {
        // Items the page already has, strings. `value` is the picked item and
        // has to be one of the items.
        const known = new Select<string>();
        known.label = 'Layer';
        known.placeholder = 'Choose a layer';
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
        // the keys skip them. That is how the list is grouped.
        known.isItemSelectable = (item) =>
            item !== 'Transport' && item !== 'Water';
        // Railways is disabled: it is in the list, dimmed, but the keys skip it
        // and it cannot be picked.
        known.isItemDisabled = (layer) => layer === 'Railways';
        known.value = 'Rivers';

        // `valuechange` is for what the user does: the value set above did not
        // dispatch it.
        const knownNote = document.createElement('small');
        knownNote.textContent = 'The page set Rivers: nothing was dispatched.';
        known.addEventListener('valuechange', (event) => {
            const { value } = (
                event as CustomEvent<SelectValueChangeDetail<string>>
            ).detail;
            knownNote.textContent = `valuechange: ${value}`;
        });

        const knownBox = document.createElement('div');
        knownBox.className = 'select-demo';
        knownBox.append(known, knownNote);

        // Objects. The select does not know what a layer is: `itemLabel` is the
        // text of one (what the field shows) and `renderItem` is how the list
        // draws it, as in the dropdown.
        const layers = new Select<Layer>();
        layers.label = 'Layer';
        layers.placeholder = 'Choose a layer';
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

        // The page adds items one at a time, and removes the one that is picked.
        const spare: Layer[] = [
            { name: 'Buildings', type: 'Polygon' },
            { name: 'Airports', type: 'Point' },
            { name: 'Power lines', type: 'Line' },
        ];

        const add = new Button();
        add.text = 'Add a layer';

        const remove = new Button();
        remove.text = 'Remove the picked one';
        remove.disabled = true;

        // Removing the picked item leaves the select with no value, without a
        // `valuechange`: the page did it, so the page updates what depends on it.
        const syncButtons = (): void => {
            add.disabled = spare.length === 0;
            remove.disabled = layers.value === undefined;
        };

        add.addEventListener('click', () => {
            const next = spare.shift();
            if (next) layers.addItem(next);
            syncButtons();
        });
        remove.addEventListener('click', () => {
            if (layers.value) layers.removeItem(layers.value);
            syncButtons();
        });

        const layersNote = document.createElement('small');
        layersNote.textContent = 'Nothing picked yet.';
        layers.addEventListener('valuechange', (event) => {
            const { value } = (
                event as CustomEvent<SelectValueChangeDetail<Layer>>
            ).detail;
            layersNote.textContent = `valuechange: ${value.name}`;
            syncButtons();
        });

        const buttons = document.createElement('div');
        buttons.className = 'row';
        buttons.append(add, remove);

        const layersBox = document.createElement('div');
        layersBox.className = 'select-demo';
        layersBox.append(layers, buttons, layersNote);

        container.append(
            pair(
                captioned(
                    'Known items, grouped, with a disabled one.',
                    knownBox
                ),
                captioned(
                    'Items added and removed, drawn by the page.',
                    layersBox
                )
            )
        );
    },
};
