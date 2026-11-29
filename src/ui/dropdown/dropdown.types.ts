import type { ElemsRecord } from '@/components';

/**
 * Draws an item. A string is shown as text (never parsed as HTML); a node is
 * put in the option as it is.
 */
type DropdownRender<T> = (item: T) => Node | string;

/** Tells whether an item is so, such as one that cannot be picked. */
type DropdownPredicate<T> = (item: T) => boolean;

/** Payload of the `itemselect` event. */
type DropdownSelectDetail<T> = { item: T; index: number };

/**
 * Payload of the `activechange` event: the position of the active item (`-1`
 * for none) and the `id` of its option (empty for none), which is what
 * `aria-activedescendant` takes.
 */
type DropdownActiveChangeDetail = { index: number; id: string };

/**
 * DOM elements managed by the Dropdown component.
 * Elements are discovered by their `data-elem` attributes.
 */
interface DropdownElements extends ElemsRecord {
    list: HTMLElement;
    message: HTMLElement;
}

export type {
    DropdownRender,
    DropdownPredicate,
    DropdownSelectDetail,
    DropdownActiveChangeDetail,
    DropdownElements,
};
