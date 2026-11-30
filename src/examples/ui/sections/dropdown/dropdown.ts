import './dropdown.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Dropdown } from '@/ui/dropdown';
import type { DropdownSelectDetail } from '@/ui/dropdown';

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
    icon: string;
}

type Entry = Layer | Heading;

const ENTRIES: Entry[] = [
    { heading: 'Transport', icon: 'fa-truck' },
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
    { heading: 'Water', icon: 'fa-droplet' },
    {
        name: 'Rivers',
        icon: 'fa-water',
        type: 'Line',
        features: 982,
        available: true,
    },
    { heading: 'Infrastructure', icon: 'fa-city' },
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

const layerNames = [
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

interface DropdownExampleElements extends ElemsRecord {
    plainInput: HTMLInputElement;
    plain: Dropdown<string>;
    richInput: HTMLInputElement;
    rich: Dropdown<Entry>;
    flippingInput: HTMLInputElement;
    flipping: Dropdown<string>;
}

/**
 * Three dropdowns, each under a text field that owns it: strings drawn as
 * text, objects drawn by the page, and one whose list opens above its field
 * when there is no room under it. The fields and the dropdowns are in the
 * markup; the items and how they are drawn are set in `afterRender()`.
 */
class DropdownExample extends WebComponent<DropdownExampleElements> {
    static readonly tagName: string = 'dropdown-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Dropdown';
    static readonly sourcePath: string = 'src/ui/dropdown/dropdown.ts';
    static readonly description: string =
        'A list that opens under an element, the anchor, with the width of it. It only draws the list and tracks the active item: it does not know where the items come from, and it does not filter. The page opens it and moves through it from the keys of its field (the focus never leaves the field): click it or press the down arrow, then the arrows, Enter or a click to pick, Escape to close. In the first one the items are strings. In the second they are objects, and the page says how to draw each one; the list shows the chosen item in bold, and opens on it. Two kinds of item cannot be picked. A disabled one (Airports, a layer that is not available) is an option, dimmed: the keys stop on it, so that a screen reader user finds it, but Enter and a click do nothing. A heading (Transport, Water and Infrastructure, each with an icon the page draws) is not an option, only text that groups the layers after it: the keys skip it, and a screen reader knows those layers by the group. A long list scrolls. The list is under the field, even if it does not fit there. With the flip attribute (or property), as in the third one, when there is no room under the field for the list and there is above it, the list opens above it (scroll the page until the field is near the bottom of the window to see it); if there is no room in either place, it stays under.';

    /** Gives each dropdown its items, and its field drives it. */
    afterRender(): void {
        this.#setUpPlain();
        this.#setUpRich();
        this.#setUpFlipping();
    }

    html(): string {
        const { tagName: dropdown } = Dropdown;

        return `
            <div class="pair">
                <div>
                    <small>Strings, drawn as text.</small>
                    <div class="dropdown-demo">
                        <input placeholder="Choose a layer" aria-label="Layer" data-elem="plainInput" />
                        <${dropdown} label="Layers" data-elem="plain"></${dropdown}>
                    </div>
                </div>

                <div>
                    <small>Objects, drawn by the page.</small>
                    <div class="dropdown-demo">
                        <input placeholder="Choose a layer" aria-label="Layer" data-elem="richInput" />
                        <${dropdown} label="Layers" data-elem="rich"></${dropdown}>
                    </div>
                </div>
            </div>

            <div class="pair">
                <div>
                    <small>Above the field when there is no room under it: flip is on.</small>
                    <div class="dropdown-demo">
                        <!-- \`flip\` is off by default: the list is under the field,
                             whatever room there is. On (the \`flip\` attribute or
                             property), with no room under the field and room above
                             it, the list opens above it. -->
                        <input placeholder="Choose a layer" aria-label="Layer" data-elem="flippingInput" />
                        <${dropdown} label="Layers" flip data-elem="flipping"></${dropdown}>
                    </div>
                </div>
            </div>
        `;
    }

    /** Strings. With no `renderItem`, an item is drawn as text. */
    #setUpPlain(): void {
        const { plain, plainInput } = this.elems;

        plain.items = layerNames;
        drive(plainInput, plain, (layer) => layer);
    }

    /**
     * Objects. The dropdown does not know what a layer is: `renderItem` draws
     * one (a string is text, a node is put in the option as it is). The
     * dropdown makes the option itself, with its role and its state.
     */
    #setUpRich(): void {
        const { rich, richInput } = this.elems;

        rich.items = ENTRIES;
        rich.renderItem = (entry) => {
            // A heading: an icon and its text. The icon is for the eyes, so the
            // screen reader, which names the group by the text, skips it.
            if ('heading' in entry) {
                const title = document.createElement('span');

                const headingIcon = document.createElement('i');
                headingIcon.className = `fa-solid ${entry.icon}`;
                headingIcon.setAttribute('aria-hidden', 'true');
                headingIcon.style.marginRight = '0.5rem';

                title.append(headingIcon, entry.heading);
                return title;
            }

            const row = document.createElement('div');
            row.className = 'layer-row';

            const icon = document.createElement('i');
            icon.className = `fa-solid ${entry.icon}`;
            icon.setAttribute('aria-hidden', 'true');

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
        // keys skip it. It heads a group: the layers after it, up to the next
        // heading, are grouped under it, and a screen reader knows them by it.
        rich.isItemSelectable = (entry) => !('heading' in entry);
        // A layer that is not available is disabled: it is in the list, dimmed,
        // and the keys stop on it so that a screen reader user finds it, but
        // Enter and a click do nothing.
        rich.isItemDisabled = (entry) => 'name' in entry && !entry.available;
        // The page knows which layer is the current one: the list shows it.
        const rivers = ENTRIES[4];
        rich.value = rivers;

        richInput.value = entryName(rivers);
        drive(richInput, rich, entryName);
    }

    #setUpFlipping(): void {
        const { flipping, flippingInput } = this.elems;

        flipping.items = layerNames;
        drive(flippingInput, flipping, (layer) => layer);
    }
}

customElements.define(DropdownExample.tagName, DropdownExample);

export { DropdownExample };
