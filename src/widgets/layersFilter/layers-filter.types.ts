import type { ElemsRecord } from '@/components';
import type { Button } from '@/ui/buttons';
import type { Select } from '@/ui/combobox';
import type { Slider, SliderThumbs } from '@/ui/slider';

/** Something that can be filtered by a number: the range the number goes over, and how it is drawn. */
interface LayersFilterItem {
    /** Unique among the items: it is how the page and the events name it. */
    id: string;
    label: string;
    /** The least and the most the number can be: what the slider goes over. */
    min: number;
    max: number;
    /** What a step of the slider is. 1 by default. */
    step?: number;
    /** What the number is measured in: it goes in the names of the two numbers and in the list. */
    unit?: string;
    /**
     * Which thumbs the slider has for this item: `both` (the default) filters by
     * a range; `upper` keeps what is up to the thumb, and `lower` what is from
     * the thumb. The number of the thumb that is not there is not shown.
     */
    thumbs?: SliderThumbs;
    /** The colours of the track of the slider, from `min` to `max`. Without them it has the default ones. */
    colors?: readonly string[];
}

/** What is kept: the things whose number is from `lower` to `upper`, both included. */
type LayersFilterRange = { lower: number; upper: number };

/** Payload of the `filterchange` event: the item, and the range the user chose for it (`null`: no filter). */
type LayersFilterChangeDetail = {
    id: string;
    filter: LayersFilterRange | null;
};

/** Payload of the `itemchange` event: the item the user picked. */
type LayersFilterItemChangeDetail = { id: string };

/** What the filter says. The page translates it: see `texts`. */
interface LayersFilterTexts {
    /** The name of the field that picks the item. */
    itemLabel: string;
    /** What the field says while no item is picked. */
    itemPlaceholder: string;
    /** The names of the two numbers: what they are measured in goes after. */
    lowerLabel: (unit?: string) => string;
    upperLabel: (unit?: string) => string;
    /** The hint of the field of each number, which is applied with Enter or by leaving the field. */
    lowerInputTitle: string;
    upperInputTitle: string;
    apply: string;
    reset: string;
    /** The heading of the list of the items that are filtered. */
    activeHeading: string;
    /** One line of that list: the range an item is filtered by. */
    range: (lower: number, upper: number, unit?: string) => string;
    /** The hint of the × that removes the filter of an item. */
    removeTitle: (itemLabel: string) => string;
}

/**
 * DOM elements managed by the LayersFilter component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface LayersFilterElements extends ElemsRecord {
    select: Select<LayersFilterItem>;
    /** The slider, the numbers and the buttons: what is off when the picked item cannot be filtered. */
    controls: HTMLElement;
    slider: Slider;
    /** The field of the minimum number: it is not shown when the slider has only the upper thumb. */
    lowerGroup: HTMLElement;
    /** The field of the maximum number: it is not shown when the slider has only the lower thumb. */
    upperGroup: HTMLElement;
    lowerLabel: HTMLElement;
    upperLabel: HTMLElement;
    lowerInput: HTMLInputElement;
    upperInput: HTMLInputElement;
    apply: Button;
    reset: Button;
    active: HTMLElement;
    heading: HTMLElement;
    list: HTMLUListElement;
}

export type {
    LayersFilterItem,
    LayersFilterRange,
    LayersFilterChangeDetail,
    LayersFilterItemChangeDetail,
    LayersFilterTexts,
    LayersFilterElements,
};
