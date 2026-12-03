import './legend.css';
import * as LegendConstants from './legend.constants';
import type {
    Layer,
    LegendBadgeClickDetail,
    LegendEntry,
    LegendLayer,
} from './legend.types';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Badges } from '@/ui/badges';
import type { Badge, BadgeClickDetail } from '@/ui/badges';

const css = LegendConstants.CSS_CLASSES;

/** An element with a class and, if it has one, the text it says. */
const create = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
    text?: string
): HTMLElementTagNameMap[K] => {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
};

/**
 * A card for each layer, which the user opens to see what its symbols and
 * colours stand for. It knows nothing of the map: the page gives it what each
 * layer says, which ones to show and in what order. It does not position
 * itself: place it with CSS or add it to a container.
 *
 * ```typescript
 * const legend = new Legend();
 * legend.layers = [
 *     {
 *         id: 'roads',
 *         label: 'Roads',
 *         icon: 'fa-solid fa-road',
 *         sublabel: 'From the national road network.',
 *         entries: [
 *             { label: 'Highway', color: '#d33' },
 *             { label: 'Street', symbol: '/street.svg' },
 *         ],
 *     },
 *     { id: 'rivers', label: 'Rivers', visible: false },
 * ];
 * // The page says what is on the map: the legend shows only that.
 * map.on('layerVisibilityChanged', ({ layerId, visible }) =>
 *     legend.setVisible(layerId, visible)
 * );
 * container.append(legend);
 * ```
 *
 * - `layers` property: the layers, from the top. A layer has an `id` (unique), a
 *   `label`, and optionally a `sublabel`, an `icon` (Font Awesome classes) and
 *   `entries`: a `label` (and `sublabel`) with a `symbol` (an image address) or
 *   a `color` (a swatch). It can also have an `image`: the picture of the whole
 *   legend, as a service draws it, under the entries or instead of them. A layer
 *   is shown unless it says `visible: false`. Giving the layers again replaces
 *   the cards, and so closes them.
 * - `setVisible(id, visible)`: shows or hides a card; it keeps its place and
 *   whether it was open. Unknown ids are ignored.
 * - `badges` of a layer: marks after its label (see `Badges`), such as filtered
 *   or failed to load. The page decides what they mean. `setBadge(id, badge)`
 *   adds one or replaces the one with the same `badge.id`; `removeBadge(id,
 *   badgeId)` takes it off. They dispatch nothing. Pressing a badge does not
 *   open or close the card.
 * - `badgeclick` event (bubbles): `{ id, badgeId }`, the layer and the badge.
 * - `order` property: the ids of the layers in the order of the cards. Setting
 *   it reorders them: the ids it does not name go after, as they were, and
 *   unknown ids are ignored. The user does not change it: the page does.
 *
 * Each card is a native `<details>`. CSS variables on the host:
 * `--legend-color`, `--legend-muted-color` and `--legend-border-color`.
 */
class Legend extends WebComponent {
    static readonly tagName: string = LegendConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

    /** The layers, from the top, with their state. */
    #layers: Layer[] = [];

    /** The card of each layer, by id. They are built once, so an open card stays open. */
    #cards = new Map<string, HTMLDetailsElement>();
    /** The badges of the card of each layer. */
    #badgeBoxes = new Map<string, Badges>();

    /** The layers, from the top. */
    get layers(): LegendLayer[] {
        return this.#layers.map((layer) => ({
            ...layer,
            badges: layer.badges?.map((badge) => ({ ...badge })),
        }));
    }

    /** @param layers - The layers, from the top. A layer is shown unless it says `visible: false`. */
    set layers(layers: readonly LegendLayer[]) {
        this.#layers = layers.map((layer) => ({
            ...layer,
            visible: layer.visible ?? true,
            badges: layer.badges?.map((badge) => ({ ...badge })),
        }));
        this.#draw();
    }

    /** The ids of the layers in the order the cards are in, from the top. */
    get order(): string[] {
        return this.#layers.map(({ id }) => id);
    }

    /** @param ids - The ids of the layers in the order to put the cards in; the ones left out go last, as they were. */
    set order(ids: readonly string[]) {
        /** Where an id is in the new order; the ones that are not named go after. */
        const position = (id: string): number => {
            const index = ids.indexOf(id);
            return index === -1 ? ids.length : index;
        };

        // The sort is stable: the layers that are not named stay as they were.
        this.#layers.sort((a, b) => position(a.id) - position(b.id));
        this.#place();
    }

    /**
     * Shows or hides the card of a layer. It does not touch the map: the page
     * says what is on it.
     *
     * @param id - The `id` of the layer. An unknown one is ignored.
     * @param visible - `true` to show the card.
     */
    setVisible(id: string, visible: boolean): void {
        const layer = this.#layers.find((each) => each.id === id);
        if (!layer) return;

        layer.visible = visible;
        const card = this.#cards.get(id);
        if (card) card.hidden = !visible;
    }

    /**
     * Adds a badge to a layer, or replaces the one with the same `id`.
     *
     * @param id - The `id` of the layer. An unknown one is ignored.
     * @param badge - The badge.
     */
    setBadge(id: string, badge: Badge): void {
        const layer = this.#layers.find((each) => each.id === id);
        if (!layer) return;

        const badges = [...(layer.badges ?? [])];
        const index = badges.findIndex((each) => each.id === badge.id);
        if (index === -1) badges.push({ ...badge });
        else badges[index] = { ...badge };

        layer.badges = badges;
        this.#showBadges(id);
    }

    /**
     * Takes a badge off a layer.
     *
     * @param id - The `id` of the layer. An unknown one is ignored.
     * @param badgeId - The `id` of the badge.
     */
    removeBadge(id: string, badgeId: string): void {
        const layer = this.#layers.find((each) => each.id === id);
        if (!layer) return;

        layer.badges = (layer.badges ?? []).filter(
            (badge) => badge.id !== badgeId
        );
        this.#showBadges(id);
    }

    /** @returns Nothing: it has no template, the cards are its children. */
    override html(): string {
        return '';
    }

    /** Draws the layers there are. */
    afterRender(): void {
        this.#draw();
    }

    /** Builds the card of every layer, and puts them in order. */
    #draw(): void {
        if (!this.rendered) return;

        this.#badgeBoxes.clear();
        this.#cards = new Map(
            this.#layers.map((layer) => [layer.id, this.#buildCard(layer)])
        );
        this.#place();
    }

    /** Puts the cards in the host in the order of the layers. */
    #place(): void {
        if (!this.rendered) return;

        this.replaceChildren(
            ...this.#layers.flatMap((layer) => this.#cards.get(layer.id) ?? [])
        );
    }

    /**
     * The card of a layer: its icon, label and badges, and inside, its text and entries.
     *
     * @param layer - The layer.
     * @returns The card.
     */
    #buildCard(layer: Layer): HTMLDetailsElement {
        const card = create('details', css.layer);
        card.hidden = !layer.visible;

        const summary = create('summary', css.summary);
        if (layer.icon) summary.append(this.#buildIcon(layer.icon));
        summary.append(create('span', css.label, layer.label));
        summary.append(this.#buildBadges(layer));

        const body = create('div', css.body);
        if (layer.sublabel) {
            body.append(create('span', css.sublabel, layer.sublabel));
        }
        if (layer.entries?.length) {
            body.append(this.#buildEntries(layer.entries));
        }
        if (layer.image) {
            body.append(this.#buildImage(layer.image, layer.label));
        }

        card.append(summary, body);
        return card;
    }

    /**
     * The badges of a layer, after its label.
     *
     * @param layer - The layer.
     * @returns The box that holds them.
     */
    #buildBadges(layer: Layer): Badges {
        const box = new Badges();
        box.items = layer.badges ?? [];
        box.addEventListener('badgeclick', (event) =>
            this.#onBadgeClick(layer.id, event as CustomEvent<BadgeClickDetail>)
        );
        // They are in the line that toggles the card: pressing one must not.
        box.addEventListener('click', (event) => event.preventDefault());

        this.#badgeBoxes.set(layer.id, box);
        return box;
    }

    /**
     * Gives the badges of a layer the ones it has now.
     *
     * @param id - The `id` of the layer.
     */
    #showBadges(id: string): void {
        const box = this.#badgeBoxes.get(id);
        const layer = this.#layers.find((each) => each.id === id);
        if (box && layer) box.items = layer.badges ?? [];
    }

    /**
     * A badge was pressed: the legend adds the layer to the event, as `badgeclick`.
     *
     * @param id - The `id` of the layer.
     * @param event - The `badgeclick` of its badges.
     */
    #onBadgeClick(id: string, event: CustomEvent<BadgeClickDetail>): void {
        event.stopPropagation();

        this.dispatchEvent(
            new CustomEvent<LegendBadgeClickDetail>(
                LegendConstants.BADGE_CLICK_EVENT,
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
        const icon = create('i', `${classes} ${css.icon}`);
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }

    /**
     * The picture of the whole legend of a layer, as a service draws it.
     *
     * @param src - The address of the picture.
     * @param label - The name of the layer, which is the text of the picture.
     * @returns The picture.
     */
    #buildImage(src: string, label: string): HTMLElement {
        const image = create('img', css.image);
        image.src = src;
        image.alt = label;
        return image;
    }

    /**
     * The list of the entries of a layer.
     *
     * @param entries - The entries.
     * @returns The list.
     */
    #buildEntries(entries: readonly LegendEntry[]): HTMLElement {
        const list = create('ul', css.entries);
        list.append(...entries.map((entry) => this.#buildEntry(entry)));
        return list;
    }

    /**
     * An entry: its symbol or swatch, and its label.
     *
     * @param entry - The entry.
     * @returns The row.
     */
    #buildEntry(entry: LegendEntry): HTMLElement {
        const item = create('li', css.entry);

        const text = create('div', css.text);
        text.append(create('span', css.entryLabel, entry.label));
        if (entry.sublabel) {
            text.append(create('span', css.entrySublabel, entry.sublabel));
        }

        item.append(this.#buildMark(entry), text);
        return item;
    }

    /**
     * What stands for the entry on the map: an image, or a square of its colour.
     *
     * @param entry - The entry.
     * @returns The image or the square.
     */
    #buildMark(entry: LegendEntry): HTMLElement {
        if (entry.symbol) {
            const symbol = create('img', css.symbol);
            symbol.src = entry.symbol;
            symbol.alt = '';
            return symbol;
        }

        const swatch = create('span', `${css.symbol} ${css.swatch}`);
        if (entry.color) swatch.style.backgroundColor = entry.color;
        swatch.setAttribute('aria-hidden', 'true');
        return swatch;
    }
}

/** Registers the legend as a custom element. */
customElements.define(Legend.tagName, Legend);

export { Legend };
