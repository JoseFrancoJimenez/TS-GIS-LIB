import './toc.css';
import * as TocConstants from './toc.constants';
import { findDropTarget } from './toc.drop';
import type { DropRow, DropTarget } from './toc.drop';
import type {
    TocBadge,
    TocBadgeClickDetail,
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
    /** What the page says of it: its badges, in order. */
    badges: TocBadge[];
    /** The classes of its icon, or `''` for a layer with none. */
    icon: string;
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

/** The group with that id, at any depth. */
const findGroup = (
    items: readonly NestedListItem[],
    id: string
): NestedListGroup | undefined => {
    for (const item of items) {
        if (!isListGroup(item)) continue;
        if (item.id === id) return item;

        const inside = findGroup(item.children, id);
        if (inside) return inside;
    }
    return undefined;
};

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
 * // The order of the toc is the order of the layers on the map: the first
 * // one is on top of the others. `order` has it now, and after every move.
 * const stack = (): void => {
 *     const { order } = toc;
 *     order.forEach((id, index) =>
 *         map.getLayer(id).setZIndex(order.length - index)
 *     );
 * };
 * toc.addEventListener('orderchange', stack);
 * stack();
 * container.append(toc);
 * ```
 *
 * - `items` property: the layers and the groups, from the top: the first one
 *   is the one at the top of the list. A group has `children`. A layer is on
 *   unless it says `visible: false`, and the user cannot change it if it says
 *   `disabled: true`. A layer can have an `icon` (the classes of a Font Awesome
 *   icon, drawn before its switch to say what kind of layer it is) and `badges`
 *   (marks that say something of it, drawn after its switch: see below). A group is
 *   open unless it says `expanded: false`, which only counts the first time the
 *   toc sees it: when the items are given again, the groups that were there stay
 *   as the user left them. The `id` of every item is unique among all of them.
 *   Read it, and it has the toc as it is now (the order, what is on, what is
 *   disabled, what its badges are and what is open), as new objects.
 * - `setVisible(id, visible)` and `setDisabled(id, disabled)`: the page changes
 *   a layer, for example when it is turned on somewhere else, or when it fails
 *   to load. They dispatch nothing, and ignore an id that is not a layer.
 * - **Badges**: a layer can have any number of them, each an icon with a name
 *   (`{ id, icon, label, tone? }`) that says something about the layer, such as
 *   that it is filtered or that it failed to load. The toc does not know what
 *   they mean: the page decides what to mark a layer with, and the words of the
 *   `label` (the name of the icon for assistive technology, and its tooltip) are
 *   its own. They are drawn after the switch, in the order they were added.
 *   `setBadge(id, badge)` adds one, or replaces the one of the layer that has the
 *   same `badge.id`, where it was; `removeBadge(id, badgeId)` takes it off. They
 *   dispatch nothing, and ignore an id that is not a layer. A `tone` (`info`,
 *   `warning` or `error`) gives the icon a colour. A badge with `clickable: true`
 *   is a button, with the label as its name, which the user can press (and reach
 *   with the keyboard); the others are only images.
 * - `badgeclick` event (bubbles): the user pressed a badge that is clickable,
 *   `{ id, badgeId }` as detail: the layer and the badge. The toc does nothing
 *   else: what pressing it means (open the filter of the layer, try it again) is
 *   up to the page.
 * - `visiblechange` event (bubbles): the user turned a layer on or off,
 *   `{ id, visible }` as detail. It is not dispatched when the page does it.
 * - `order` property (read only): the ids of the layers in the order the toc
 *   shows them, from the top, going through the groups (a group's layers are
 *   where the group is). The position of a layer in it, `order.indexOf(id)`, is
 *   its place in the stack, which is what a map needs to draw them in that
 *   order. It is right before the toc renders, and after every change.
 * - `orderchange` event (bubbles): the user moved an item, `{ id, parentId,
 *   index, order }` as detail: where the item is now (the group it is in, `null`
 *   for the top, and its position there) and the same `order`. Nothing is
 *   dispatched when the page gives the toc its items. The toc itself does not
 *   draw the layers: what the order means (which one is on top of the map) is
 *   up to the page.
 * - The item that the user moved last, with the handle or with the buttons, is
 *   marked as if it was selected (the class `is-moved` on its row), so that it is
 *   easy to see where it went. It stays marked until the user presses anywhere
 *   that is not a button or a handle that moves an item of the toc (pressing one
 *   of those marks the item that is moved next), or the page gives the toc its
 *   items again. What the page does with the toc does not mark anything.
 * - An item moves only inside its group: it can be put before or after the
 *   others of its group, and never in another group, nor out of its own (the
 *   groups themselves move among their siblings, with what they hold). Each
 *   item has, at the end of its row, a handle to drag it with the pointer (a
 *   line shows where it goes; letting it go over a sibling puts it before it, in
 *   its upper half, or after it, in the lower one; under the last one, at the
 *   end of the group; Escape cancels) and two buttons, up and down. The handle
 *   is hidden from assistive technology and the keyboard: the buttons are what
 *   they use. The focus stays on the button that was pressed, or goes to the
 *   other one if it cannot move any more.
 * - `move-up-label` and `move-down-label` attributes (or the `moveUpLabel` and
 *   `moveDownLabel` properties): the names of the two buttons, which show only an
 *   icon. Defaults: "Move up" and "Move down". The buttons are in a group that
 *   has the label of the item as its name, so a screen reader says which one is
 *   moved. The toc needs Font Awesome, as the panel's close button does.
 *
 * CSS variables on the host: `--toc-indent` (of a group's items), `--toc-gap`
 * (inside a row), `--toc-indicator-color` (of the line that shows where a
 * dragged item goes) and `--toc-moved-background` (of the item that was moved
 * last: set it to `transparent` to not mark it). The nested list's own
 * variables (`--nested-list-*`) work too.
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
    /** Listens for the press that ends the mark of the item that was moved: only while there is a mark. */
    #unmarkMoved: AbortController | null = null;
    #switches = new Map<string, Switch>();
    /** The box that holds the badges of each layer. */
    #badgeBoxes = new Map<string, HTMLElement>();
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

    /** The ids of the layers in the order the toc shows them, from the top. */
    get order(): string[] {
        return this.#layerIds(
            this.rendered
                ? this.elems.list.items
                : this.#toListItems(this.#items)
        );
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

    /**
     * Adds a badge to a layer, or replaces the one it has with the same `id`,
     * in its place. Dispatches nothing.
     */
    setBadge(id: string, badge: TocBadge): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        const index = record.badges.findIndex(({ id }) => id === badge.id);
        if (index === -1) record.badges.push({ ...badge });
        else record.badges[index] = { ...badge };
        this.#showBadges(id);
    }

    /** Takes a badge off a layer. Dispatches nothing. */
    removeBadge(id: string, badgeId: string): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        record.badges = record.badges.filter(({ id }) => id !== badgeId);
        this.#showBadges(id);
    }

    /** Tells the list how to draw the rows, and draws the items there are. */
    afterRender(): void {
        const { list } = this.elems;
        // The rows are drawn by the toc: a layer with its switch and the
        // controls, a group with the controls next to its button.
        list.renderLeaf = (leaf) => this.#buildLayerRow(leaf.id);
        list.renderGroup = (group) => this.#buildControls(group.id);
        this.#draw();
    }

    /** Every attribute it observes is a name of a button. */
    attributeChangedCallback(
        _name: string,
        oldValue: string | null,
        newValue: string | null
    ): void {
        if (oldValue === newValue || !this.rendered) return;
        this.#syncLabels();
    }

    /** A drag in progress is of no use to an element that left the page. */
    disconnectedCallback(): void {
        this.#endDrag(false);
        this.#clearMoved();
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
                badges: group
                    ? []
                    : (item.badges ?? []).map((badge) => ({ ...badge })),
                icon: group ? '' : (item.icon ?? ''),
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

        this.#clearMoved();
        this.#switches.clear();
        this.#badgeBoxes.clear();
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
                    ...(record?.badges.length
                        ? {
                              badges: record.badges.map((badge) => ({
                                  ...badge,
                              })),
                          }
                        : {}),
                    ...(record?.icon ? { icon: record.icon } : {}),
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

    /** A layer: its icon (if any), its switch, which has its label, and the controls. */
    #buildLayerRow(id: string): HTMLElement {
        const record = this.#records.get(id);
        const row = document.createElement('div');
        row.className = css.row;

        if (record?.icon) row.append(this.#buildIcon(record.icon));

        const toggle = new Switch().configure({
            className: css.switch,
            text: record?.label ?? '',
            checked: record?.visible ?? true,
            disabled: record?.disabled ?? false,
        });
        // Only the user flips it through its own `change`: setting `checked`
        // from the page does not dispatch one.
        toggle.addEventListener('change', () => this.#onToggle(id, toggle));
        this.#switches.set(id, toggle);

        row.append(toggle, this.#buildBadges(id), this.#buildControls(id));
        return row;
    }

    /** The box of the badges of a layer, with the ones it has. */
    #buildBadges(id: string): HTMLElement {
        const box = document.createElement('span');
        box.className = css.badges;

        this.#badgeBoxes.set(id, box);
        this.#showBadges(id);
        return box;
    }

    /** Draws the badges of a layer again: the box is hidden while it has none. */
    #showBadges(id: string): void {
        const box = this.#badgeBoxes.get(id);
        const badges = this.#records.get(id)?.badges ?? [];
        if (!box) return;

        box.replaceChildren(
            ...badges.map((badge) => this.#buildBadge(id, badge))
        );
        box.hidden = badges.length === 0;
    }

    /** A badge: an icon that says what it is for assistive technology. */
    #buildBadge(
        layerId: string,
        { id, icon, label, tone, clickable }: TocBadge
    ): HTMLElement {
        const classes = [css.badge, tone && `${css.badge}--${tone}`];

        if (!clickable) {
            const image = document.createElement('i');
            image.className = [icon, ...classes].filter(Boolean).join(' ');
            image.setAttribute('role', 'img');
            image.setAttribute('aria-label', label);
            image.title = label;
            return image;
        }

        // A button: the icon is decoration, and the button has the name.
        const button = document.createElement('button');
        button.type = 'button';
        button.className = [css.badgeButton, ...classes]
            .filter(Boolean)
            .join(' ');
        button.setAttribute('aria-label', label);
        button.title = label;
        button.addEventListener('click', () => this.#onBadgeClick(layerId, id));

        const glyph = document.createElement('i');
        glyph.className = icon;
        glyph.setAttribute('aria-hidden', 'true');
        button.append(glyph);
        return button;
    }

    #onBadgeClick(id: string, badgeId: string): void {
        this.dispatchEvent(
            new CustomEvent<TocBadgeClickDetail>(
                TocConstants.BADGE_CLICK_EVENT,
                { detail: { id, badgeId }, bubbles: true }
            )
        );
    }

    /** The icon of a layer: decoration, so assistive technology skips it. */
    #buildIcon(classes: string): HTMLElement {
        const icon = document.createElement('i');
        icon.className = `${classes} ${css.icon}`;
        icon.setAttribute('aria-hidden', 'true');
        return icon;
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

        const up = new Button().configure({
            className: css.move,
            icon: TocConstants.ICONS.up,
            title: this.moveUpLabel,
        });
        up.addEventListener('click', () => this.#moveBy(id, -1));

        const down = new Button().configure({
            className: css.move,
            icon: TocConstants.ICONS.down,
            title: this.moveDownLabel,
        });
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
        this.#markMoved(id);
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
                        order: this.order,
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
        const row = (event.currentTarget as HTMLElement).closest('li');
        this.#drag = { id, row, target: null, abort };

        this.classList.add(css.dragging);
        row?.classList.add(css.dragged);
        this.#followPointer(abort.signal);
    }

    /**
     * Follows the drag until `signal` is aborted: the pointer moving, letting
     * go (the item is dropped) or being cancelled, and Escape (cancels). They
     * are on the document, as the pointer leaves the handle as soon as it moves.
     */
    #followPointer(signal: AbortSignal): void {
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
            this.#dropRows(drag.id, from.parentId),
            event.clientY,
            from
        );
        this.#showTarget(drag.target);
    };

    /**
     * The siblings of the dragged item, from the top to the bottom, without it:
     * an item only moves inside its group. Each one is all of its block (a
     * group is its line and what it holds), as it moves as one.
     */
    #dropRows(draggedId: string, parentId: string | null): DropRow[] {
        const { list } = this.elems;
        const siblings =
            parentId === null
                ? list.items
                : (findGroup(list.items, parentId)?.children ?? []);
        const rows: DropRow[] = [];

        siblings.forEach((item, index) => {
            if (item.id === draggedId) return;

            const rect = list
                .rowOf(item.id)
                ?.closest('li')
                ?.getBoundingClientRect();
            if (rect) {
                rows.push({
                    id: item.id,
                    index,
                    top: rect.top,
                    bottom: rect.bottom,
                });
            }
        });
        return rows;
    }

    /** Shows where the dragged item would go: a line over or under a sibling. */
    #showTarget(target: DropTarget | null): void {
        const { list, indicator } = this.elems;
        const row = target && list.rowOf(target.marker.rowId)?.closest('li');
        if (!target || !row) {
            indicator.hidden = true;
            return;
        }

        const rect = row.getBoundingClientRect();
        const host = this.getBoundingClientRect();
        const line = target.marker.kind === 'before' ? rect.top : rect.bottom;

        indicator.hidden = false;
        indicator.style.left = `${rect.left - host.left}px`;
        indicator.style.width = `${rect.width}px`;
        indicator.style.top = `${line - host.top}px`;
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

        this.#syncMoves();
        this.#markMoved(id);
        this.#dispatchOrderChange(id);
    }

    /**
     * The user moved an item: its row is the one that is marked, and no other,
     * until the user presses somewhere else.
     */
    #markMoved(id: string): void {
        for (const row of this.querySelectorAll<HTMLElement>('li[data-id]')) {
            row.classList.toggle(css.moved, row.dataset.id === id);
        }

        this.#unmarkMoved?.abort();
        this.#unmarkMoved = new AbortController();
        // The press is on the document, and seen before whatever is pressed
        // can stop it, since the mark ends wherever the user presses.
        document.addEventListener('pointerdown', this.#onPressAway, {
            capture: true,
            signal: this.#unmarkMoved.signal,
        });
    }

    /** No row is marked, and the toc stops listening for the press that ends the mark. */
    #clearMoved(): void {
        this.#unmarkMoved?.abort();
        this.#unmarkMoved = null;
        for (const row of this.querySelectorAll<HTMLElement>(
            `li.${css.moved}`
        )) {
            row.classList.remove(css.moved);
        }
    }

    /** A press ends the mark, unless it is on what moves an item of this toc. */
    #onPressAway = (event: PointerEvent): void => {
        const { target } = event;
        const mover =
            target instanceof Element
                ? target.closest(`.${css.move}, .${css.handle}`)
                : null;

        if (mover && this.contains(mover)) return;
        this.#clearMoved();
    };
}

/** Registers the toc as a custom element. */
customElements.define(Toc.tagName, Toc);

export { Toc };
