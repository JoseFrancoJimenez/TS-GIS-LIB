import type { Badge } from '@/ui/badges';

/** A line of the legend of a layer: what a symbol or a colour on the map stands for. */
interface LegendEntry {
    label: string;
    /** A second line, smaller, under the label. */
    sublabel?: string;
    /** The address of an image, drawn before the label. It wins over `color`. */
    symbol?: string;
    /** A CSS colour: a swatch drawn before the label when there is no `symbol`. White if there is neither. */
    color?: string;
}

/** The legend of a layer: a card that the user opens and closes. */
interface LegendLayer {
    /** Unique among the layers: it is how the page names the layer. */
    id: string;
    label: string;
    /** A line of text under the label, inside the card. */
    sublabel?: string;
    /**
     * The classes of an icon (Font Awesome, as in the button) drawn before the
     * label, to say what kind of layer it is. It is decoration: the label says
     * it all, so the icon is hidden from assistive technology.
     */
    icon?: string;
    /** What the symbols of the layer stand for. A layer with none has only its text. */
    entries?: readonly LegendEntry[];
    /** Whether the card is shown. It is unless it says `false`. */
    visible?: boolean;
    /**
     * What the page says of the layer: marks drawn after its label, in this
     * order, such as one that says it is filtered or that it failed to load. The
     * `id` of each is unique among the badges of the layer.
     */
    badges?: readonly Badge[];
}

/** A layer as the legend keeps it: it always knows whether the card is shown. */
type Layer = LegendLayer & { visible: boolean };

/** Payload of the `badgeclick` event: the layer, and the badge that was pressed. */
type LegendBadgeClickDetail = { id: string; badgeId: string };

export type { LegendEntry, LegendLayer, Layer, LegendBadgeClickDetail };
