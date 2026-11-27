import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@/ui/buttons';
import '@/ui/switch';
import { DisclosureButton, DragButton, ToggleButton } from '@/ui/buttons';
import { MapUIShell } from '@/ui/mapShell';
import { Overlay } from '@/ui/overlay';
import { Toolbar } from '@/ui/toolbar';
import type { Switch } from '@/ui/switch';

type Attrs = Record<string, string>;
type Variant = { label: string; attrs: Attrs };

const log = document.getElementById('log')!;

const write = (message: string): void => {
    const line = document.createElement('div');
    line.textContent = message;
    log.append(line);
    log.scrollTop = log.scrollHeight;
};

/** Every way the content of a button can be configured. */
const CONTENTS: Variant[] = [
    { label: 'Text only', attrs: { text: 'Text' } },
    {
        label: 'Icon only',
        attrs: { icon: 'demo-icon-layers', title: 'Layers' },
    },
    {
        label: 'Icon + text (start)',
        attrs: { text: 'Save', icon: 'demo-icon-save' },
    },
    {
        label: 'Icon + text (end)',
        attrs: { text: 'Next', icon: 'demo-icon-next', 'icon-position': 'end' },
    },
];

/** Every way the content of a switch can be configured. */
const SWITCH_CONTENTS: Variant[] = [
    { label: 'Label at the end (default)', attrs: { text: 'Label' } },
    {
        label: 'Label at the start',
        attrs: { text: 'Label', 'label-position': 'start' },
    },
    { label: 'No visible text', attrs: { title: 'No visible text' } },
];

const DISABLED: Attrs = { disabled: '' };

const BUTTON_STATES: Variant[] = [
    { label: 'Enabled', attrs: {} },
    { label: 'Disabled', attrs: DISABLED },
];

const SWITCH_STATES: Variant[] = [
    { label: 'Off', attrs: {} },
    { label: 'On', attrs: { checked: '' } },
    { label: 'Off, disabled', attrs: DISABLED },
    { label: 'On, disabled', attrs: { checked: '', ...DISABLED } },
];

const TOGGLE_STATES: Variant[] = [
    { label: 'Off', attrs: {} },
    { label: 'On', attrs: { pressed: '' } },
    { label: 'Off, disabled', attrs: DISABLED },
    { label: 'On, disabled', attrs: { pressed: '', ...DISABLED } },
];

const DISCLOSURE_STATES: Variant[] = [
    { label: 'Collapsed', attrs: { 'aria-expanded': 'false' } },
    { label: 'Expanded', attrs: { 'aria-expanded': 'true' } },
    {
        label: 'Collapsed, disabled',
        attrs: { 'aria-expanded': 'false', ...DISABLED },
    },
    {
        label: 'Expanded, disabled',
        attrs: { 'aria-expanded': 'true', ...DISABLED },
    },
];

const DRAG_STATES: Variant[] = BUTTON_STATES;

/** The drag button has no default icon or title: each one is given explicitly. */
const DRAG_CONTENTS: Variant[] = [
    {
        label: 'Grip icon (Font Awesome)',
        attrs: { icon: 'fa-solid fa-grip-vertical', title: 'Move' },
    },
    ...CONTENTS,
];

/** What a cell holds next to its button. */
type Companion = 'none' | 'panel' | 'card';

let panelCount = 0;

const create = (tag: string, attrs: Attrs): HTMLElement => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    return element;
};

/**
 * One cell: the button, plus what it works with. A disclosure button gets the
 * panel it controls; a drag button gets a card to move, inside a fixed-size
 * slot so the table keeps its shape when the card is dragged away.
 */
const createCell = (
    tag: string,
    attrs: Attrs,
    companion: Companion
): HTMLTableCellElement => {
    const cell = document.createElement('td');

    if (companion === 'panel') {
        const id = `panel-${++panelCount}`;
        const panel = create('div', { id, class: 'panel' });
        panel.textContent = 'Panel content';
        // The panel goes into the DOM before the button so the button finds it
        // when it renders.
        cell.append(panel);
        attrs = { ...attrs, 'aria-controls': id };
        cell.prepend(create(tag, attrs));
    } else if (companion === 'card') {
        const card = create('div', { class: 'card' });
        card.append(create(tag, attrs), 'Drag me');
        const slot = create('div', { class: 'slot' });
        slot.append(card);
        cell.append(slot);
    } else {
        cell.append(create(tag, attrs));
    }

    return cell;
};

/**
 * Builds a table with one button for every content (rows) × state (columns)
 * combination. The table is filled while detached and attached at the end, so
 * every button is connected after its panel exists.
 */
const buildMatrix = (
    containerId: string,
    tag: string,
    states: Variant[],
    contents: Variant[] = CONTENTS,
    companion: Companion = 'none'
): void => {
    const table = document.createElement('table');
    table.className = 'matrix';

    const head = table.createTHead().insertRow();
    head.append(document.createElement('th'));
    for (const state of states) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = state.label;
        head.append(th);
    }

    const body = table.createTBody();
    for (const content of contents) {
        const row = body.insertRow();
        const th = document.createElement('th');
        th.scope = 'row';
        th.textContent = content.label;
        row.append(th);

        for (const state of states) {
            row.append(
                createCell(tag, { ...content.attrs, ...state.attrs }, companion)
            );
        }
    }

    document.getElementById(containerId)!.append(table);
};

buildMatrix('button-matrix', 'button-component', BUTTON_STATES);
buildMatrix('toggle-matrix', 'toggle-button-component', TOGGLE_STATES);
buildMatrix(
    'disclosure-matrix',
    'disclosure-button-component',
    DISCLOSURE_STATES,
    CONTENTS,
    'panel'
);
buildMatrix(
    'drag-matrix',
    'drag-button-component',
    DRAG_STATES,
    DRAG_CONTENTS,
    'card'
);
buildMatrix(
    'switch-matrix',
    'switch-component',
    SWITCH_STATES,
    SWITCH_CONTENTS
);

/** Two overlays, each opened by a button. Opening one closes the other. */
const buildOverlayDemo = (): void => {
    const controls = document.getElementById('overlay-controls')!;
    const stage = document.getElementById('overlay-stage')!;

    const list = (items: string[]): HTMLElement => {
        const element = document.createElement('ul');
        element.style.margin = '0';
        element.style.paddingLeft = '1.25rem';
        element.append(
            ...items.map((text) => {
                const item = document.createElement('li');
                item.textContent = text;
                return item;
            })
        );
        return element;
    };

    const overlays: Overlay[] = [];
    const demos = [
        { label: 'Layers', items: ['Roads', 'Rivers', 'Buildings'] },
        { label: 'Legend', items: ['Primary', 'Secondary', 'Tertiary'] },
    ];

    for (const { label, items } of demos) {
        const overlay = new Overlay();
        overlay.label = label;
        overlay.content = list(items);
        overlay.open = label === 'Layers';
        overlays.push(overlay);
        stage.append(overlay);
        overlay.style.setProperty('--overlay-width', '14rem');

        const button = create('button-component', { text: label });
        button.addEventListener('click', () => overlay.toggle());
        controls.append(button);
    }

    // Whoever manages the overlays decides how they relate to each other.
    stage.addEventListener('openchange', (event) => {
        const opened = event.target as Overlay;
        if (!opened.open) return;
        for (const overlay of overlays) {
            if (overlay !== opened) overlay.open = false;
        }
    });
};

buildOverlayDemo();

/**
 * A map shell with two toolbars. The left one is the composer's job: for each
 * tool it makes a button and an overlay, and opens the overlay on click.
 */
const buildToolbarDemo = (): void => {
    const shell = new MapUIShell();
    const left = new Toolbar();
    left.label = 'Panels';
    const right = new Toolbar();
    right.label = 'View';
    right.orientation = 'horizontal';

    const tools = [
        { label: 'Layers', icon: 'fa-layer-group', text: 'Roads, rivers' },
        { label: 'Legend', icon: 'fa-list', text: 'Primary, secondary' },
        { label: 'Search', icon: 'fa-magnifying-glass', text: 'Find a place' },
    ];

    const overlays: Overlay[] = [];
    for (const { label, icon, text } of tools) {
        const button = create('button-component', {
            icon: `fa-solid ${icon}`,
            title: label,
        });
        const overlay = new Overlay();
        overlay.label = label;
        const content = document.createElement('p');
        content.textContent = text;
        overlay.content = content;

        button.addEventListener('click', () => overlay.toggle());
        overlays.push(overlay);
        left.addContent(button);
        shell.addContent(overlay);
    }

    for (const [icon, title, attrs] of [
        ['fa-plus', 'Zoom in', {}],
        ['fa-minus', 'Zoom out', {}],
        ['fa-house', 'Home (disabled)', DISABLED],
        ['fa-expand', 'Full screen', {}],
    ] as const) {
        right.addContent(
            create('button-component', {
                icon: `fa-solid ${icon}`,
                title,
                ...attrs,
            })
        );
    }

    shell.addContent(left, 'topLeft');
    shell.addContent(right, 'topRight');

    shell.addEventListener('openchange', (event) => {
        const opened = event.target as Overlay;
        if (!opened.open) return;
        for (const overlay of overlays) {
            if (overlay !== opened) overlay.open = false;
        }
    });

    document.getElementById('toolbar-shell')!.append(shell);
};

buildToolbarDemo();

// One delegated listener: `change` bubbles from every toggle, disclosure and switch.
document.addEventListener('openchange', (event) => {
    const overlay = event.target as Overlay;
    write(`overlay "${overlay.label}": open=${overlay.open}`);
});

document.addEventListener('change', (event) => {
    const target = event.target;
    const name = (target as HTMLElement).getAttribute?.('text') ?? 'icon only';

    // The switch's change comes from its inner input, so look for the host.
    const switchHost =
        target instanceof Element
            ? target.closest<Switch>('switch-component')
            : null;

    if (switchHost) {
        const label = switchHost.getAttribute('text') ?? switchHost.title;
        write(`switch "${label}": checked=${switchHost.checked}`);
    } else if (target instanceof ToggleButton) {
        write(`toggle "${name}": pressed=${target.pressed}`);
    } else if (target instanceof DisclosureButton) {
        write(`disclosure "${name}": expanded=${target.expanded}`);
    } else if (target instanceof DragButton && event instanceof CustomEvent) {
        const { left, top } = event.detail;
        write(`drag "${name}": left=${left}, top=${top}`);
    }
});
