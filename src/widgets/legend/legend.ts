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
 * Legend component: a card for each layer, which the user opens to see what the
 * symbols and the colours of the layer stand for. It knows nothing about the map
 * or about where the layers are kept: the page gives it what each layer says and
 * tells it which ones to show and in what order. It does not position itself:
 * place it, size it and make it scroll with CSS, or add it to a container, such
 * as a panel.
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
 * - `layers` property: the layers, from the top: the first one is the first
 *   card. A layer has an `id` (unique), a `label`, and optionally a `sublabel`
 *   (a line of text inside the card), an `icon` (the classes of a Font Awesome
 *   icon, drawn before the label) and `entries`: each one is a `label` (and a
 *   `sublabel`) with a `symbol` (an image address) or a `color` (a swatch)
 *   before it. A layer is shown unless it says `visible: false`. Giving the
 *   layers again replaces the cards, and so closes them. Read it, and it has the
 *   layers as they are now (the order and which are shown), as new objects.
 * - `setVisible(id, visible)`: shows or hides the card of a layer. A card that
 *   is hidden keeps its place and whether it was open. It ignores an id that is
 *   not a layer.
 * - `badges` of a layer: marks drawn after its label, in the line of the card,
 *   that say something about the layer, such as that it is filtered or that it
 *   failed to load (`{ id, icon, label, tone?, clickable? }`: see `Badges`, the
 *   component that draws them). The legend does not know what they mean: the page
 *   decides, and the words are its own. `setBadge(id, badge)` adds one, or
 *   replaces the one of the layer with the same `badge.id`, where it was;
 *   `removeBadge(id, badgeId)` takes it off. They dispatch nothing, and ignore an
 *   id that is not a layer. Pressing a badge does not open or close the card.
 * - `badgeclick` event (bubbles): the user pressed a badge that is clickable,
 *   `{ id, badgeId }` as detail: the layer and the badge. What it means is up to
 *   the page.
 * - `order` property: the ids of the layers in the order the cards are in. Set
 *   it, and the cards go in that order: the ids it does not name go after the
 *   ones it does, as they were, and the ids that are not a layer are ignored.
 *   The user does not change it: the page does, so that the legend is in the
 *   same order as whatever else shows the layers.
 *
 * Each card is a native `<details>`, so the keyboard and the screen reader work
 * as the browser has them. The legend has no text of its own.
 *
 * CSS variables on the host: `--legend-color` (the text), `--legend-muted-color`
 * (the lines under a label and the arrow) and `--legend-border-color` (the lines
 * between the cards).
 */
class Legend extends WebComponent {
    static readonly tagName: string = LegendConstants.tagName;
    static readonly rootClass: RootClasses = css.root;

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

    set order(ids: readonly string[]) {
        const position = (id: string): number => {
            const index = ids.indexOf(id);
            return index === -1 ? ids.length : index;
        };

        // The sort is stable: the layers that are not named stay as they were.
        this.#layers.sort((a, b) => position(a.id) - position(b.id));
        this.#place();
    }

    /** Shows or hides the card of a layer. */
    setVisible(id: string, visible: boolean): void {
        const layer = this.#layers.find((each) => each.id === id);
        if (!layer) return;

        layer.visible = visible;
        const card = this.#cards.get(id);
        if (card) card.hidden = !visible;
    }

    /**
     * Adds a badge to a layer, or replaces the one it has with the same `id`,
     * in its place. Dispatches nothing, and ignores an id that is not a layer.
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

    /** Takes a badge off a layer. Dispatches nothing, and ignores an id that is not a layer. */
    removeBadge(id: string, badgeId: string): void {
        const layer = this.#layers.find((each) => each.id === id);
        if (!layer) return;

        layer.badges = (layer.badges ?? []).filter(
            (badge) => badge.id !== badgeId
        );
        this.#showBadges(id);
    }

    /** It has no template: the cards are its children, drawn in `afterRender()`. */
    override html(): string {
        return '';
    }

    /** Draws the layers there are. Before the first render there is nowhere to. */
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

    /** The card of a layer: its icon and label, and inside, its text and entries. */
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

        card.append(summary, body);
        return card;
    }

    /** The badges of a layer, after its label, with the ones it has. */
    #buildBadges(layer: Layer): Badges {
        const box = new Badges();
        box.badges = layer.badges ?? [];
        box.addEventListener('badgeclick', (event) =>
            this.#onBadgeClick(layer.id, event as CustomEvent<BadgeClickDetail>)
        );
        // The badges are in the line that opens and closes the card: pressing
        // one does not open or close it.
        box.addEventListener('click', (event) => event.preventDefault());

        this.#badgeBoxes.set(layer.id, box);
        return box;
    }

    /** Gives the badges of a layer the ones it has now. */
    #showBadges(id: string): void {
        const box = this.#badgeBoxes.get(id);
        const layer = this.#layers.find((each) => each.id === id);
        if (box && layer) box.badges = layer.badges ?? [];
    }

    /**
     * A badge of a layer was pressed. What the badges tell is the badge, and the
     * legend says which layer it is on: the event it tells is its own.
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

    /** The icon of a layer: decoration, so assistive technology skips it. */
    #buildIcon(classes: string): HTMLElement {
        const icon = create('i', `${classes} ${css.icon}`);
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }

    #buildEntries(entries: readonly LegendEntry[]): HTMLElement {
        const list = create('ul', css.entries);
        list.append(...entries.map((entry) => this.#buildEntry(entry)));
        return list;
    }

    /** An entry: its symbol or swatch, and its label. */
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

    /** What stands for the entry on the map: an image, or a square of its colour. */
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
