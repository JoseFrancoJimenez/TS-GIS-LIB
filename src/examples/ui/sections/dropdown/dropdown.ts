import './dropdown.css';
import { Dropdown } from '@/ui/dropdown';
import type { DropdownSelectDetail } from '@/ui/dropdown';
import { captioned, pair } from '../../shared/pair';
import type { ExampleSection } from '../section.types';

interface Layer {
    name: string;
    icon: string;
    type: string;
    features: number;
    /** A layer that is not available is in the list, but cannot be picked. */
    available: boolean;
}

/** The title of a group of layers: it is in the list, but it is not a layer. */
interface Heading {
    heading: string;
}

type Entry = Layer | Heading;

const ENTRIES: Entry[] = [
    { heading: 'Transport' },
    {
        name: 'Roads',
        icon: 'fa-road',
        type: 'Line',
        features: 12403,
        available: true,
    },
    {
        name: 'Airports',
        icon: 'fa-plane',
        type: 'Point',
        features: 214,
        available: false,
    },
    { heading: 'Water' },
    {
        name: 'Rivers',
        icon: 'fa-water',
        type: 'Line',
        features: 982,
        available: true,
    },
    { heading: 'Infrastructure' },
    {
        name: 'Buildings',
        icon: 'fa-building',
        type: 'Polygon',
        features: 48120,
        available: true,
    },
    {
        name: 'Power lines',
        icon: 'fa-bolt',
        type: 'Line',
        features: 3377,
        available: true,
    },
];

/** The text of an entry. */
const entryName = (entry: Entry): string =>
    'heading' in entry ? entry.heading : entry.name;

/**
 * What whoever owns a dropdown does. The dropdown draws the list and keeps
 * track of the active item, but it never has the focus: the owner, here a text
 * field that only shows the choice, opens the list and moves through it from
 * its own key presses. (A select, or a typeahead, will do this for the page.)
 */
const drive = <T>(
    input: HTMLInputElement,
    dropdown: Dropdown<T>,
    textOf: (item: T) => string
): void => {
    input.readOnly = true;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', dropdown.listId);
    input.setAttribute('aria-expanded', 'false');

    // The list goes under this field, as wide as it is.
    dropdown.anchor = input;

    // The screen reader hears the active item although the focus is here, for
    // as long as the list is open.
    const syncActive = (): void => {
        if (dropdown.open && dropdown.activeId) {
            input.setAttribute('aria-activedescendant', dropdown.activeId);
        } else {
            input.removeAttribute('aria-activedescendant');
        }
    };
    dropdown.addEventListener('activechange', syncActive);

    const setOpen = (open: boolean): void => {
        // It opens on the item chosen last, if there is one.
        if (open && !dropdown.open) {
            dropdown.activeIndex =
                dropdown.value === undefined
                    ? -1
                    : dropdown.items.indexOf(dropdown.value);
        }
        dropdown.open = open;
        input.setAttribute('aria-expanded', String(open));
        syncActive();
    };

    input.addEventListener('click', () => setOpen(true));
    input.addEventListener('blur', () => setOpen(false));
    input.addEventListener('keydown', (event) => {
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                if (dropdown.open) dropdown.move(1);
                else setOpen(true);
                break;
            case 'ArrowUp':
                event.preventDefault();
                if (dropdown.open) dropdown.move(-1);
                break;
            case 'Enter':
                if (!dropdown.open) break;
                event.preventDefault();
                dropdown.selectActive();
                break;
            case 'Escape':
                setOpen(false);
                break;
        }
    });

    // A pick (click or Enter) is the owner's to answer: it shows it and closes.
    dropdown.addEventListener('itemselect', (event) => {
        const { item } = (event as CustomEvent<DropdownSelectDetail<T>>).detail;
        input.value = textOf(item);
        setOpen(false);
    });
};

export const dropdownSection: ExampleSection = {
    id: 'dropdown',
    title: 'Dropdown',
    description:
        'A list that opens under an element, the anchor, with the width of it. It only draws the list and tracks the active item: it does not know where the items come from, and it does not filter. The page opens it and moves through it from the keys of its field (the focus never leaves the field): click it or press the down arrow, then the arrows, Enter or a click to pick, Escape to close. In the first one the items are strings. In the second they are objects, and the page says how to draw each one; the list shows the chosen item in bold, and opens on it. Two kinds of item cannot be picked, and the keys skip both. A disabled one (Airports, a layer that is not available) is an option dimmed so the user sees it is there. One that cannot be selected (the headings Transport, Water and Infrastructure) is not an option, only text to group the others by. A long list scrolls.',
    render(container) {
        // Strings. With no `renderItem`, an item is drawn as text.
        const plain = new Dropdown<string>();
        plain.label = 'Layers';
        plain.items = [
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

        const plainInput = document.createElement('input');
        plainInput.placeholder = 'Choose a layer';
        plainInput.setAttribute('aria-label', 'Layer');
        drive(plainInput, plain, (layer) => layer);

        const plainBox = document.createElement('div');
        plainBox.className = 'dropdown-demo';
        plainBox.append(plainInput, plain);

        // Objects. The dropdown does not know what a layer is: `renderItem`
        // draws one (a string is text, a node is put in the option as it is).
        // The dropdown makes the option itself, with its role and its state.
        const rich = new Dropdown<Entry>();
        rich.label = 'Layers';
        rich.items = ENTRIES;
        rich.renderItem = (entry) => {
            // A heading is only its text.
            if ('heading' in entry) return entry.heading;

            const row = document.createElement('div');
            row.className = 'layer-row';

            const icon = document.createElement('i');
            icon.className = `fa-solid ${entry.icon}`;

            const name = document.createElement('strong');
            name.textContent = entry.name;

            const detail = document.createElement('small');
            detail.textContent = entry.available
                ? `${entry.type} · ${entry.features} features`
                : `${entry.type} · not available`;

            row.append(icon, name, detail);
            return row;
        };
        // A heading is not an option, only text: it cannot be selected, and the
        // keys skip it, which is how the list is grouped.
        rich.isItemSelectable = (entry) => !('heading' in entry);
        // A layer that is not available is disabled: it is in the list, dimmed
        // so the user sees it is there, but the keys skip it and it cannot be
        // picked.
        rich.isItemDisabled = (entry) => 'name' in entry && !entry.available;
        // The page knows which layer is the current one: the list shows it.
        const rivers = ENTRIES[4];
        rich.value = rivers;

        const richInput = document.createElement('input');
        richInput.placeholder = 'Choose a layer';
        richInput.setAttribute('aria-label', 'Layer');
        richInput.value = entryName(rivers);
        drive(richInput, rich, entryName);

        const richBox = document.createElement('div');
        richBox.className = 'dropdown-demo';
        richBox.append(richInput, rich);

        container.append(
            pair(
                captioned('Strings, drawn as text.', plainBox),
                captioned('Objects, drawn by the page.', richBox)
            )
        );
    },
};
