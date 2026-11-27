export type Attrs = Record<string, string>;

/** One row or column of a matrix: a label and the attributes it sets. */
export type Variant = { label: string; attrs: Attrs };

/** What a cell holds next to its button. */
export type Companion = 'none' | 'target' | 'card';

export const DISABLED: Attrs = { disabled: '' };

/** Every way the content of a button can be configured. */
export const CONTENTS: Variant[] = [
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

export const BUTTON_STATES: Variant[] = [
    { label: 'Enabled', attrs: {} },
    { label: 'Disabled', attrs: DISABLED },
];

let targetCount = 0;

export const create = (tag: string, attrs: Attrs = {}): HTMLElement => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    return element;
};

/**
 * One cell: the button, plus what it works with. A disclosure button gets the
 * element it controls; a drag button gets a card to move, inside a fixed-size
 * slot so the table keeps its shape when the card is dragged away.
 */
const createCell = (
    tag: string,
    attrs: Attrs,
    companion: Companion
): HTMLTableCellElement => {
    const cell = document.createElement('td');

    if (companion === 'target') {
        const id = `disclosure-target-${++targetCount}`;
        const target = create('div', { id, class: 'disclosure-target' });
        target.textContent = 'Controlled content';
        // The target goes into the DOM before the button so the button finds
        // it when it renders.
        cell.append(target);
        cell.prepend(create(tag, { ...attrs, 'aria-controls': id }));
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
 * Appends to `container` a table with one button for every content (rows) ×
 * state (columns) combination. The table is filled while detached and
 * attached at the end, so every button is connected after its target exists.
 */
export const buildMatrix = (
    container: HTMLElement,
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

    container.append(table);
};
