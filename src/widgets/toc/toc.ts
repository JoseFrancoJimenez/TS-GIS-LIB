import './toc.css';
import * as TocConstants from './toc.constants';
import { findDropTarget } from './toc.drop';
import type { DropRow, DropTarget } from './toc.drop';
import type {
    TocElements,
    TocGroup,
    TocItem,
    TocLayer,
    TocOrderChangeDetail,
    TocVisibleChangeDetail,
} from './toc.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { NestedList } from '@/ui/nestedList';
import type { NestedListGroup, NestedListItem } from '@/ui/nestedList';
import { Switch } from '@/ui/switch';

const css = TocConstants.CSS_CLASSES;

/** What the toc knows of an item, by its id. */
interface ItemRecord {
    label: string;
    isGroup: boolean;
    /** Layers only. */
    visible: boolean;
    disabled: boolean;
}

/** The two buttons that move an item, to keep them right after each move. */
interface MoveButtons {
    up: Button;
    down: Button;
}

/** What only exists while an item is being dragged. */
interface Drag {
    id: string;
    /** The `<li>` of the item, dimmed while it is dragged. */
    row: HTMLElement | null;
    /** Where it would go if the pointer was let go now. */
    target: DropTarget | null;
    abort: AbortController;
}

const isTocGroup = (item: TocItem): item is TocGroup => 'children' in item;

const isListGroup = (item: NestedListItem): item is NestedListGroup =>
    'children' in item;

/**
 * Table of contents component: a list of layers, which the user turns on and
 * off and reorders, and that can be in groups. It knows nothing about the map
 * or about where the layers are kept: the page gives it the layers and does
 * with what the user does what it needs (show or hide a layer, change the order
 * they are drawn in). It is a `NestedList` with a switch in each layer and the
 * controls to move each item. It does not position itself: place it with CSS or
 * add it to a container, such as a panel.
 *
 * ```typescript
 * const toc = new Toc();
 * toc.items = [
 *     { id: 'boundaries', label: 'Boundaries' },
 *     {
 *         id: 'transport',
 *         label: 'Transport',
 *         children: [
 *             { id: 'roads', label: 'Roads' },
 *             { id: 'railways', label: 'Railways', visible: false },
 *         ],
 *     },
 * ];
 * toc.addEventListener('visiblechange', (event) => {
 *     const { id, visible } = (event as CustomEvent<TocVisibleChangeDetail>)
 *         .detail;
 *     map.getLayer(id).setVisible(visible);
 * });
 * toc.addEventListener('orderchange', (event) => {
 *     const { order } = (event as CustomEvent<TocOrderChangeDetail>).detail;
 *     // The first one is on top of the others.
 *     order.forEach((id, index) => map.getLayer(id).setZIndex(order.length - index));
 * });
 * container.append(toc);
 * ```
 *
 * - `items` property: the layers and the groups, from the top: the first one
 *   is the one at the top of the list. A group has `children`. A layer is on
 *   unless it says `visible: false`, and the user cannot change it if it says
 *   `disabled: true`. A group is open unless it says `expanded: false`, which
 *   only counts the first time the toc sees it: when the items are given again,
 *   the groups that were there stay as the user left them. The `id` of every
 *   item is unique among all of them. Read it, and it has the toc as it is now
 *   (the order, what is on, what is disabled and what is open), as new objects.
 * - `setVisible(id, visible)` and `setDisabled(id, disabled)`: the page changes
 *   a layer, for example when it is turned on somewhere else, or when it fails
 *   to load. They dispatch nothing, and ignore an id that is not a layer.
 * - `visiblechange` event (bubbles): the user turned a layer on or off,
 *   `{ id, visible }` as detail. It is not dispatched when the page does it.
 * - `orderchange` event (bubbles): the user moved an item, `{ id, parentId,
 *   index, order }` as detail: where the item is now (the group it is in, `null`
 *   for the top, and its position there) and the ids of all the layers in the
 *   order the toc shows them. Nothing is dispatched when the page gives the
 *   toc its items. The toc itself does not draw the layers: what the order
 *   means (which one is on top of the map) is up to the page.
 * - Each item has, at the end of its row, a handle to drag it, which moves it
 *   among the others, also into another group (over a group, in the first third
 *   of it, it goes before it; in the rest, in it; a group that is closed also
 *   has a last third, after it); Escape cancels. It is only for the pointer
 *   (it is hidden from assistive technology and the keyboard): the keyboard has
 *   the two buttons next to it, up and down, which move the item among its
 *   siblings, in its group. The focus stays on the button that was pressed, or
 *   goes to the other one if it cannot move any more.
 * - `move-up-label` and `move-down-label` attributes (or the `moveUpLabel` and
 *   `moveDownLabel` properties): the names of the two buttons, which show only an
 *   icon. Defaults: "Move up" and "Move down". The buttons are in a group that
 *   has the label of the item as its name, so a screen reader says which one is
 *   moved. The toc needs Font Awesome, as the panel's close button does.
 *
 * CSS variables on the host: `--toc-indent` (of a group's items), `--toc-gap`
 * (inside a row) and `--toc-indicator-color` (of the line, and of the group,
 * that show where a dragged item goes). The nested list's own variables
 * (`--nested-list-*`) work too.
 */
class Toc extends WebComponent<TocElements> {
    static readonly tagName: string = TocConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    static get observedAttributes(): string[] {
        return [...TocConstants.OBSERVED_ATTRIBUTES];
    }

    #items: readonly TocItem[] = [];
    #records = new Map<string, ItemRecord>();
    /** The groups the list has been given, to tell which ones are new. */
    #seenGroups = new Set<string>();
    /** The groups to open when there is a list: new, and open at the start. */
    #toOpen = new Set<string>();
    #switches = new Map<string, Switch>();
    #moves = new Map<string, MoveButtons>();
    #drag: Drag | null = null;

    /** The layers and the groups, from the top. */
    get items(): readonly TocItem[] {
        return this.rendered
            ? this.#snapshot(this.elems.list.items)
            : this.#items;
    }

    set items(items: readonly TocItem[]) {
        this.#items = items;
        this.#records = new Map();
        const opensAtStart = new Set<string>();
        this.#index(items, opensAtStart);

        // A group the list has already seen stays as the user left it.
        this.#toOpen = new Set(
            [...opensAtStart].filter((id) => !this.#seenGroups.has(id))
        );
        this.#draw();
    }

    /** Name of the button that moves an item up. */
    get moveUpLabel(): string {
        return (
            this.getAttribute('move-up-label') ||
            TocConstants.DEFAULTS.moveUpLabel
        );
    }

    set moveUpLabel(value: string) {
        this.setAttribute('move-up-label', value);
    }

    /** Name of the button that moves an item down. */
    get moveDownLabel(): string {
        return (
            this.getAttribute('move-down-label') ||
            TocConstants.DEFAULTS.moveDownLabel
        );
    }

    set moveDownLabel(value: string) {
        this.setAttribute('move-down-label', value);
    }

    /** Turns a layer on or off. Dispatches nothing. */
    setVisible(id: string, visible: boolean): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        record.visible = visible;
        const toggle = this.#switches.get(id);
        if (toggle) toggle.checked = visible;
    }

    /** Lets the user turn a layer on and off, or not. Dispatches nothing. */
    setDisabled(id: string, disabled: boolean): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        record.disabled = disabled;
        const toggle = this.#switches.get(id);
        if (toggle) toggle.disabled = disabled;
    }

    afterRender(): void {
        const { list } = this.elems;
        // The rows are drawn by the toc: a layer with its switch and the
        // controls, a group with the controls next to its button.
        list.renderLeaf = (leaf) => this.#buildLayerRow(leaf.id);
        list.renderGroup = (group) => this.#buildControls(group.id);
        this.#draw();
    }

    attributeChangedCallback(
        _name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;
        this.#syncLabels();
    }

    disconnectedCallback(): void {
        this.#endDrag(false);
    }

    /**
     * The list, and the line that shows where a dragged item goes (hidden until
     * then, and not for assistive technology).
     */
    html(): string {
        return `
            <${NestedList.tagName} class="${css.list}" data-elem="list"></${NestedList.tagName}>
            <div class="${css.indicator}" data-elem="indicator" aria-hidden="true" hidden></div>
        `;
    }

    /** What the toc knows of every item, by id, from the items it is given. */
    #index(items: readonly TocItem[], opensAtStart: Set<string>): void {
        for (const item of items) {
            const group = isTocGroup(item);
            this.#records.set(item.id, {
                label: item.label,
                isGroup: group,
                visible: group ? true : (item.visible ?? true),
                disabled: group ? false : (item.disabled ?? false),
            });
            if (!group) continue;

            // A group is open unless it says it is not.
            if (item.expanded !== false) opensAtStart.add(item.id);
            this.#index(item.children, opensAtStart);
        }
    }

    /**
     * Gives the list the items: a layer is only its `id` (it has no label of
     * its own, since the switch has it) and a group its label and what it holds.
     * The rows are drawn again, and the groups that are new and open are opened.
     * Before the first render there is no list: it waits for it.
     */
    #draw(): void {
        if (!this.rendered) return;

        this.#switches.clear();
        this.#moves.clear();
        const { list } = this.elems;
        list.items = this.#toListItems(this.#items);
        for (const id of this.#toOpen) list.expand(id);
        this.#toOpen.clear();
        this.#seenGroups = new Set(
            [...this.#records].filter(([, r]) => r.isGroup).map(([id]) => id)
        );
        this.#syncMoves();
    }

    #toListItems(items: readonly TocItem[]): NestedListItem[] {
        return items.map((item) =>
            isTocGroup(item)
                ? {
                      id: item.id,
                      label: item.label,
                      children: this.#toListItems(item.children),
                  }
                : { id: item.id }
        );
    }

    /** The toc as it is now: the order of the list, with what the toc knows. */
    #snapshot(items: readonly NestedListItem[]): TocItem[] {
        const { list } = this.elems;

        return items.map((item) => {
            const record = this.#records.get(item.id);
            const label = record?.label ?? '';
            if (!isListGroup(item)) {
                return {
                    id: item.id,
                    label,
                    visible: record?.visible ?? true,
                    disabled: record?.disabled ?? false,
                } satisfies TocLayer;
            }
            return {
                id: item.id,
                label,
                children: this.#snapshot(item.children),
                expanded: list.expandedIds.includes(item.id),
            } satisfies TocGroup;
        });
    }

    /** A layer: its switch, which has its label, and the controls. */
    #buildLayerRow(id: string): HTMLElement {
        const record = this.#records.get(id);
        const row = document.createElement('div');
        row.className = css.row;

        const toggle = new Switch();
        toggle.className = css.switch;
        toggle.text = record?.label ?? '';
        toggle.checked = record?.visible ?? true;
        toggle.disabled = record?.disabled ?? false;
        // Only the user flips it through its own `change`: setting `checked`
        // from the page does not dispatch one.
        toggle.addEventListener('change', () => this.#onToggle(id, toggle));
        this.#switches.set(id, toggle);

        row.append(toggle, this.#buildControls(id));
        return row;
    }

    /**
     * What moves an item: a handle to drag it (for the pointer only) and two
     * buttons that move it among its siblings. They are a group named after the
     * item, so each button is announced as "move up" for that item.
     */
    #buildControls(id: string): HTMLElement {
        const controls = document.createElement('div');
        controls.className = css.controls;
        controls.setAttribute('role', 'group');
        controls.setAttribute('aria-label', this.#records.get(id)?.label ?? '');

        const handle = document.createElement('span');
        handle.className = css.handle;
        handle.setAttribute('aria-hidden', 'true');
        const grip = document.createElement('i');
        grip.className = TocConstants.ICONS.handle;
        handle.append(grip);
        handle.addEventListener('pointerdown', (event) =>
            this.#startDrag(event, id)
        );

        const up = new Button();
        up.className = css.move;
        up.icon = TocConstants.ICONS.up;
        up.title = this.moveUpLabel;
        up.addEventListener('click', () => this.#moveBy(id, -1));

        const down = new Button();
        down.className = css.move;
        down.icon = TocConstants.ICONS.down;
        down.title = this.moveDownLabel;
        down.addEventListener('click', () => this.#moveBy(id, 1));

        this.#moves.set(id, { up, down });
        controls.append(handle, up, down);
        return controls;
    }

    #syncLabels(): void {
        for (const { up, down } of this.#moves.values()) {
            up.title = this.moveUpLabel;
            down.title = this.moveDownLabel;
        }
    }

    /** The first of its siblings cannot go up, nor the last go down. */
    #syncMoves(): void {
        const sync = (items: readonly NestedListItem[]): void => {
            items.forEach((item, index) => {
                const buttons = this.#moves.get(item.id);
                if (buttons) {
                    buttons.up.disabled = index === 0;
                    buttons.down.disabled = index === items.length - 1;
                }
                if (isListGroup(item)) sync(item.children);
            });
        };
        sync(this.elems.list.items);
    }

    /** The user flipped a switch. */
    #onToggle(id: string, toggle: Switch): void {
        const record = this.#records.get(id);
        if (record) record.visible = toggle.checked;

        this.dispatchEvent(
            new CustomEvent<TocVisibleChangeDetail>(
                TocConstants.VISIBLE_CHANGE_EVENT,
                { detail: { id, visible: toggle.checked }, bubbles: true }
            )
        );
    }

    /** One of the buttons: moves the item among its siblings, a place up or down. */
    #moveBy(id: string, delta: -1 | 1): void {
        const { list } = this.elems;
        const at = list.locate(id);
        if (!at) return;

        const buttons = this.#moves.get(id);
        const pressed = delta < 0 ? buttons?.up : buttons?.down;
        const other = delta < 0 ? buttons?.down : buttons?.up;

        const to = { parentId: at.parentId, index: at.index + delta };
        if (!list.move(id, to)) return;

        this.#syncMoves();
        // The item may be the first or the last now, and the button that was
        // pressed (which had the focus) cannot be used any more.
        if (pressed?.disabled) other?.focus();
        this.#dispatchOrderChange(id);
    }

    /** Dispatches `orderchange` for an item that was moved. */
    #dispatchOrderChange(id: string): void {
        const at = this.elems.list.locate(id);
        if (!at) return;

        this.dispatchEvent(
            new CustomEvent<TocOrderChangeDetail>(
                TocConstants.ORDER_CHANGE_EVENT,
                {
                    detail: {
                        id,
                        parentId: at.parentId,
                        index: at.index,
                        order: this.#layerIds(this.elems.list.items),
                    },
                    bubbles: true,
                }
            )
        );
    }

    /** The ids of the layers in the order of the list, from the top. */
    #layerIds(items: readonly NestedListItem[]): string[] {
        return items.flatMap((item) =>
            isListGroup(item) ? this.#layerIds(item.children) : [item.id]
        );
    }

    /** The pointer is pressed on the handle of an item. */
    #startDrag(event: PointerEvent, id: string): void {
        if (this.#drag || event.button !== 0) return;

        // Not to select text, nor to scroll or start a native drag.
        event.preventDefault();

        const abort = new AbortController();
        const { signal } = abort;
        const row = (event.currentTarget as HTMLElement).closest('li');
        this.#drag = { id, row, target: null, abort };

        this.classList.add(css.dragging);
        row?.classList.add(css.dragged);

        // On the document: the pointer leaves the handle as soon as it moves.
        document.addEventListener('pointermove', this.#onDragMove, { signal });
        document.addEventListener(
            'pointerup',
            (up) => {
                this.#onDragMove(up);
                this.#endDrag(true);
            },
            { signal }
        );
        document.addEventListener('pointercancel', () => this.#endDrag(false), {
            signal,
        });
        document.addEventListener(
            'keydown',
            (key) => {
                if (key.key !== 'Escape') return;
                key.preventDefault();
                this.#endDrag(false);
            },
            { signal }
        );
    }

    #onDragMove = (event: PointerEvent): void => {
        const drag = this.#drag;
        const from = drag && this.elems.list.locate(drag.id);
        if (!drag || !from) return;

        drag.target = findDropTarget(
            this.#dropRows(drag.id),
            event.clientY,
            from
        );
        this.#showTarget(drag.target);
    };

    /**
     * The rows that are on the screen, from the top to the bottom, without the
     * dragged item and what it holds. The rows of a group that is closed are not
     * on the screen: they have no height.
     */
    #dropRows(draggedId: string): DropRow[] {
        const { list } = this.elems;
        const rows: DropRow[] = [];

        const visit = (
            items: readonly NestedListItem[],
            parentId: string | null
        ): void => {
            items.forEach((item, index) => {
                if (item.id === draggedId) return;

                const rect = list.rowOf(item.id)?.getBoundingClientRect();
                if (rect && rect.height > 0) {
                    rows.push({
                        id: item.id,
                        parentId,
                        index,
                        isGroup: isListGroup(item),
                        expanded: list.expandedIds.includes(item.id),
                        childCount: isListGroup(item)
                            ? item.children.length
                            : 0,
                        top: rect.top,
                        bottom: rect.bottom,
                    });
                }
                if (isListGroup(item)) visit(item.children, item.id);
            });
        };
        visit(list.items, null);
        return rows;
    }

    /** Shows where the dragged item would go: a line, or the group it goes in. */
    #showTarget(target: DropTarget | null): void {
        const { list, indicator } = this.elems;
        const row = target && list.rowOf(target.marker.rowId);
        if (!target || !row) {
            indicator.hidden = true;
            return;
        }

        // Under everything it is as wide as the whole list, at the bottom of it.
        const { kind } = target.marker;
        const rect = (kind === 'end' ? list : row).getBoundingClientRect();
        const host = this.getBoundingClientRect();
        const line = kind === 'before' ? rect.top : rect.bottom;

        indicator.hidden = false;
        indicator.classList.toggle(css.into, kind === 'into');
        indicator.style.left = `${rect.left - host.left}px`;
        indicator.style.width = `${rect.width}px`;
        indicator.style.top = `${(kind === 'into' ? rect.top : line) - host.top}px`;
        indicator.style.height = kind === 'into' ? `${rect.height}px` : '';
    }

    /** The pointer is let go (`drop`) or the drag is cancelled. */
    #endDrag(drop: boolean): void {
        const drag = this.#drag;
        if (!drag) return;

        this.#drag = null;
        drag.abort.abort();
        this.classList.remove(css.dragging);
        drag.row?.classList.remove(css.dragged);
        if (this.rendered) this.elems.indicator.hidden = true;

        if (drop && drag.target) this.#dropOn(drag.id, drag.target);
    }

    /** Moves the item to the place it was dropped in, if that is a change. */
    #dropOn(id: string, target: DropTarget): void {
        const { list } = this.elems;
        const to = { parentId: target.parentId, index: target.index };
        if (!list.move(id, to)) return;

        // Dropped in a group that was closed: it opens, to see where it went.
        if (target.parentId !== null) list.expand(target.parentId);
        this.#syncMoves();
        this.#dispatchOrderChange(id);
    }
}

/** Registers the toc as a custom element. */
customElements.define(Toc.tagName, Toc);

export { Toc };
