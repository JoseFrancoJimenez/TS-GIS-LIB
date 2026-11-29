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
    sourcePath: 'src/ui/select/select.ts',
    description:
        'A field that shows the item that was picked and opens the list of the items there are. It is a text field that cannot be typed in, with a dropdown under it: it knows its items and does not filter them. Click it, or use the arrow keys, Enter or Space, to open it; the arrows move, Enter or a click pick, Escape closes. The first one has a value from the start, two headings, drawn with an icon, that group the items (text that cannot be selected, which the keys skip) and a disabled item (dimmed: the keys stop on it, but it cannot be picked). In the second the page adds and removes items (a removed one goes back to the layers it can add), and says how the list draws each one. The select tells the page when the user picks another item, but not when the page itself changes the value or the items. The list is under the field, even if it does not fit there; with the flip attribute (or property), as in the third one, when there is no room under the field for the list and there is above it, it opens above it (scroll the page until the field is near the bottom of the window to see it).',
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

        // The page adds items one at a time, and removes the one that is
        // picked. A removed layer goes back to the spare ones, at the end, so
        // it can be added again.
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
            const picked = layers.value;
            if (picked) {
                layers.removeItem(picked);
                spare.push(picked);
            }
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

        // `flip` is off by default: the list is under the field, whatever room there
        // is. On (the `flip` attribute or property), with no room under the field
        // and room above it, the list opens above it.
        const flipping = new Select<string>();
        flipping.label = 'Layer';
        flipping.placeholder = 'Choose a layer';
        flipping.items = [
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
        flipping.flip = true;

        const flippingBox = document.createElement('div');
        flippingBox.className = 'select-demo';
        flippingBox.append(flipping);

        const flippingRow = document.createElement('div');
        flippingRow.className = 'pair';
        flippingRow.append(
            captioned(
                'Above the field when there is no room under it: flip is on.',
                flippingBox
            )
        );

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
            ),
            flippingRow
        );
    },
};
