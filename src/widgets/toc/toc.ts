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

/**
 * Whether an item of the toc is a group (it has `children`).
 *
 * @param item - The item.
 * @returns `true` for a group; it narrows the type.
 */
const isTocGroup = (item: TocItem): item is TocGroup => 'children' in item;

/**
 * Whether an item of the list is a group (it has `children`).
 *
 * @param item - The item.
 * @returns `true` for a group; it narrows the type.
 */
const isListGroup = (item: NestedListItem): item is NestedListGroup =>
    'children' in item;

/**
 * A list of layers, which the user turns on and off, in groups if needed. A
 * layer here is an item of the list (an `id`, a `label`...), not a layer of the
 * map: the toc knows nothing of the map, the page gives it the items and acts on
 * what the user does (`visiblechange`). It is a `NestedList` with a switch in
 * each layer, in the order it is given: the user cannot move them. It does not
 * position itself.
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
 * - `items` property: the layers and groups, from the top. A group has
 *   `children`. A layer is on unless `visible: false`, and the user cannot
 *   change it if `disabled: true`. A layer can have an `icon` (Font Awesome
 *   classes) and `badges`. A group is open unless `expanded: false`, which only
 *   counts the first time the toc sees it: when the items are given again, the
 *   groups keep what the user left. Ids are unique among all the items. Reading
 *   it gives the toc as it is now, as new objects.
 * - `setVisible(id, visible)` and `setDisabled(id, disabled)`: the page shows a
 *   layer as on or off, or as disabled, for example when it is turned on
 *   somewhere else or fails to load. They only move the switch: they do not
 *   touch the map or dispatch events, and they ignore unknown ids.
 * - `setBadge(id, badge)` and `removeBadge(id, badgeId)`: add a badge to a layer
 *   (or replace the one with the same `badge.id`), or take it off. See
 *   `Badges`: the page decides what they mean. They dispatch nothing.
 * - `badgeclick` event (bubbles): `{ id, badgeId }`, the layer and the badge
 *   pressed. What it means is up to the page.
 * - `visiblechange` event (bubbles): `{ id, visible }`, when the user turns a
 *   layer on or off (not when the page does).
 *
 * CSS variables on the host: `--toc-indent`, `--toc-gap`, and the
 * `--nested-list-*` ones.
 */
class Toc extends WebComponent<TocElements> {
    static readonly tagName: string = TocConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The items as the page gave them. */
    #items: readonly TocItem[] = [];

    /** What the toc knows of every item, by `id`. */
    #records = new Map<string, ItemRecord>();

    /** The groups the list has been given, to tell which ones are new. */
    #seenGroups = new Set<string>();
    /** The groups to open when there is a list: new, and open at the start. */
    #toOpen = new Set<string>();
    /** The switch of each layer drawn, by `id`. */
    #switches = new Map<string, Switch>();

    /** The box that holds the badges of each layer. */
    #badgeBoxes = new Map<string, Badges>();

    /** The layers and the groups as they are now (on or off, disabled, badges, open groups), not as they were given. */
    get items(): readonly TocItem[] {
        return this.rendered
            ? this.#snapshot(this.elems.list.items)
            : this.#items;
    }

    /**
     * @param items - The layers and the groups. A group the toc has already seen
     * stays as the user left it.
     */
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

    /**
     * Shows a layer as on or off, as when something else turned it on or off. It
     * only moves the switch: the toc never touches the map, and it does not
     * dispatch `visiblechange`.
     *
     * @param id - The `id` of the layer. An unknown one, or a group, is ignored.
     * @param visible - `true` for on.
     */
    setVisible(id: string, visible: boolean): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        record.visible = visible;
        const toggle = this.#switches.get(id);
        if (toggle) toggle.checked = visible;
    }

    /**
     * Disables or enables the switch of a layer, as when the layer failed to load.
     * The user cannot flip a disabled one. Dispatches nothing.
     *
     * @param id - The `id` of the layer. An unknown one, or a group, is ignored.
     * @param disabled - `true` to disable it.
     */
    setDisabled(id: string, disabled: boolean): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        record.disabled = disabled;
        const toggle = this.#switches.get(id);
        if (toggle) toggle.disabled = disabled;
    }

    /**
     * Adds a badge to a layer, or replaces the one with the same `id`.
     * Dispatches nothing.
     *
     * @param id - The `id` of the layer. An unknown one, or a group, is ignored.
     * @param badge - The badge.
     */
    setBadge(id: string, badge: Badge): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        const index = record.badges.findIndex(({ id }) => id === badge.id);
        if (index === -1) record.badges.push({ ...badge });
        else record.badges[index] = { ...badge };
        this.#showBadges(id);
    }

    /**
     * Takes a badge off a layer. Dispatches nothing.
     *
     * @param id - The `id` of the layer. An unknown one, or a group, is ignored.
     * @param badgeId - The `id` of the badge.
     */
    removeBadge(id: string, badgeId: string): void {
        const record = this.#records.get(id);
        if (!record || record.isGroup) return;

        record.badges = record.badges.filter(({ id }) => id !== badgeId);
        this.#showBadges(id);
    }

    /** Tells the list how to draw a layer, and draws the items. */
    afterRender(): void {
        const { list } = this.elems;
        // The toc draws a layer; the list draws a group.
        list.renderLeaf = (leaf) => this.#buildLayerRow(leaf.id);
        this.#draw();
    }

    /** @returns The markup: the list that holds the layers and the groups. */
    html(): string {
        return `
            <${NestedList.tagName} class="${css.list}" data-elem="list"></${NestedList.tagName}>
        `;
    }

    /**
     * Takes note of what the toc knows of every item, by `id`, from the items it is given.
     *
     * @param items - The items to take note of, at any depth.
     * @param opensAtStart - The set the `id` of every group that starts open is added to.
     */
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
     * Gives the list the items (a layer is only its `id`, as its switch has the
     * label) and opens the groups that are new and open.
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

    /**
     * The items as the list needs them: a layer is only its `id`, as its switch has the label.
     *
     * @param items - The layers and the groups.
     * @returns The items of the list.
     */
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

    /**
     * What the `items` getter gives: the order of the list, with what the toc
     * knows of each item (on or off, disabled, badges) and which groups are open.
     *
     * @param items - The items of the list, in its order.
     * @returns The items of the toc.
     */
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

    /**
     * A layer: its icon, its switch (which has the label) and its badges.
     *
     * @param id - The `id` of the layer.
     * @returns The row.
     */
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
        // Only the user's flip dispatches `change`, not setting `checked`.
        toggle.addEventListener('change', () => this.#onToggle(id, toggle));
        this.#switches.set(id, toggle);

        row.append(toggle, this.#buildBadges(id));
        return row;
    }

    /**
     * The badges of a layer.
     *
     * @param id - The `id` of the layer.
     * @returns The box that holds them.
     */
    #buildBadges(id: string): Badges {
        const box = new Badges();
        box.addEventListener('badgeclick', (event) =>
            this.#onBadgeClick(id, event as CustomEvent<BadgeClickDetail>)
        );

        this.#badgeBoxes.set(id, box);
        this.#showBadges(id);
        return box;
    }

    /**
     * Gives the badges of a layer the ones it has now.
     *
     * @param id - The `id` of the layer.
     */
    #showBadges(id: string): void {
        const box = this.#badgeBoxes.get(id);
        if (box) box.items = this.#records.get(id)?.badges ?? [];
    }

    /**
     * A badge was pressed: the toc adds the layer to the event, as `badgeclick`.
     *
     * @param id - The `id` of the layer.
     * @param event - The `badgeclick` of its badges.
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

    /**
     * The icon of a layer: decoration.
     *
     * @param classes - The classes of the icon, as in Font Awesome.
     * @returns The icon.
     */
    #buildIcon(classes: string): HTMLElement {
        const icon = document.createElement('i');
        icon.className = `${classes} ${css.icon}`;
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }

    /**
     * The user flipped a switch: the layer is on or off, and `visiblechange` says so.
     *
     * @param id - The `id` of the layer.
     * @param toggle - Its switch.
     */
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
