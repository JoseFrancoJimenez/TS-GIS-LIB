import type { Badge } from '@/ui/badges';

/** A line of the legend of a layer: what a symbol or a colour on the map stands for. */
interface LegendEntry {
    label: string;
    /** A second line, smaller, under the label. */
    sublabel?: string;
    /** The address of an image, drawn before the label. It wins over `color`. */
    symbol?: string;
    /** A CSS colour: a swatch before the label when there is no `symbol`. */
    color?: string;
}

/** The legend of a layer: a card that the user opens and closes. */
interface LegendLayer {
    /** Unique among the layers: it is how the page names the layer. */
    id: string;
    label: string;
    /** A line of text under the label, inside the card. */
    sublabel?: string;
    /** The classes of an icon (Font Awesome) drawn before the label. It is decoration. */
    icon?: string;
    /** What the symbols of the layer stand for. A layer with none has only its text. */
    entries?: readonly LegendEntry[];
    /**
     * The address of a picture of the whole legend, as a service draws it (a WMS
     * `GetLegendGraphic`, say). It goes under the entries (or alone, in a layer
     * with none), as big as it is, up to the width of the card. Its description
     * is the label of the layer.
     */
    image?: string;
    /** Whether the card is shown. It is unless it says `false`. */
    visible?: boolean;
    /** Marks drawn after its label, in this order. The `id` of each is unique among the layer's badges. */
    badges?: readonly Badge[];
}

/** A layer as the legend keeps it: it always knows whether the card is shown. */
type Layer = LegendLayer & { visible: boolean };

/** Payload of the `badgeclick` event: the layer, and the badge that was pressed. */
type LegendBadgeClickDetail = { id: string; badgeId: string };

export type { LegendEntry, LegendLayer, Layer, LegendBadgeClickDetail };
