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
}

export type { LegendEntry, LegendLayer };
