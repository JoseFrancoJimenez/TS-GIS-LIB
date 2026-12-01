import './toc.css';
import * as TocConstants from './toc.constants';
import type {
    ItemRecord,
    TocBadgeClickDetail,
    TocElements,
    TocGroup,
    TocItem,
    TocLayer,
    TocVisibleChangeDetail,
} from './toc.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Badges } from '@/ui/badges';
import type { Badge, BadgeClickDetail } from '@/ui/badges';
import { NestedList } from '@/ui/nestedList';
import type { NestedListGroup, NestedListItem } from '@/ui/nestedList';
import { Switch } from '@/ui/switch';

const css = TocConstants.CSS_CLASSES;

const isTocGroup = (item: TocItem): item is TocGroup => 'children' in item;

const isListGroup = (item: NestedListItem): item is NestedListGroup =>
    'children' in item;

/**
 * Table of contents component: a list of layers, which the user turns on and
 * off, and that can be in groups. It knows nothing about the map or about where
 * the layers are kept: the page gives it the layers and does with what the user
 * does what it needs (show or hide a layer). It is a `NestedList` with a switch
 * in each layer. It only shows the layers in the order it is given: the user
 * cannot move them. It does not position itself: place it with CSS or add it to
 * a container, such as a panel.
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
 *   Read it, and it has the toc as it is now (what is on, what is disabled, what
 *   its badges are and what is open), as new objects.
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
 *
 * CSS variables on the host: `--toc-indent` (of a group's items) and `--toc-gap`
 * (inside a row). The nested list's own variables (`--nested-list-*`) work too.
 */
class Toc extends WebComponent<TocElements> {
    static readonly tagName: string = TocConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    #items: readonly TocItem[] = [];
    #records = new Map<string, ItemRecord>();
    /** The groups the list has been given, to tell which ones are new. */
    #seenGroups = new Set<string>();
    /** The groups to open when there is a list: new, and open at the start. */
    #toOpen = new Set<string>();
    #switches = new Map<string, Switch>();
    /** The box that holds the badges of each layer. */
    #badgeBoxes = new Map<string, Badges>();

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
    setBadge(id: string, badge: Badge): void {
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

    /** Tells the list how to draw a layer, and draws the items there are. */
    afterRender(): void {
        const { list } = this.elems;
        // A layer is drawn by the toc: its icon, its switch and its badges. A
        // group is the list's own: a button with its label, and what it holds.
        list.renderLeaf = (leaf) => this.#buildLayerRow(leaf.id);
        this.#draw();
    }

    /** The list that holds the layers and the groups. */
    html(): string {
        return `
            <${NestedList.tagName} class="${css.list}" data-elem="list"></${NestedList.tagName}>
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

        this.#switches.clear();
        this.#badgeBoxes.clear();
        const { list } = this.elems;
        list.items = this.#toListItems(this.#items);
        for (const id of this.#toOpen) list.expand(id);
        this.#toOpen.clear();
        this.#seenGroups = new Set(
            [...this.#records].filter(([, r]) => r.isGroup).map(([id]) => id)
        );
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

    /** A layer: its icon (if any), its switch, which has its label, and its badges. */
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

        row.append(toggle, this.#buildBadges(id));
        return row;
    }

    /** The badges of a layer, with the ones it has. */
    #buildBadges(id: string): Badges {
        const box = new Badges();
        box.addEventListener('badgeclick', (event) =>
            this.#onBadgeClick(id, event as CustomEvent<BadgeClickDetail>)
        );

        this.#badgeBoxes.set(id, box);
        this.#showBadges(id);
        return box;
    }

    /** Gives the badges of a layer the ones it has now. */
    #showBadges(id: string): void {
        const box = this.#badgeBoxes.get(id);
        if (box) box.badges = this.#records.get(id)?.badges ?? [];
    }

    /**
     * A badge of a layer was pressed. What the badges tell is the badge, and
     * the toc says which layer it is on: the one it tells is its own.
     */
    #onBadgeClick(id: string, event: CustomEvent<BadgeClickDetail>): void {
        event.stopPropagation();

        this.dispatchEvent(
            new CustomEvent<TocBadgeClickDetail>(
                TocConstants.BADGE_CLICK_EVENT,
                { detail: { id, badgeId: event.detail.badgeId }, bubbles: true }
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
}

/** Registers the toc as a custom element. */
customElements.define(Toc.tagName, Toc);

export { Toc };
