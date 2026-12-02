import type { ComboboxElements } from '../base/combobox.types';

/** Payload of the `valuechange` event: the item the user picked. */
type SelectValueChangeDetail<T> = { value: T };

/**
 * DOM elements managed by the Select component: the field and the text input,
 * as in any combobox. Elements are discovered by their
 * `data-elem` attributes.
 */
type SelectElements = ComboboxElements;

export type { SelectValueChangeDetail, SelectElements };
