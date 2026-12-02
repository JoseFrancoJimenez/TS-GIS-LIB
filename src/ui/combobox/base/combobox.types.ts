import type { ElemsRecord } from '@/components';

/**
 * DOM elements a combobox has, whatever it is (a select, a typeahead): the
 * field that holds the list, and the text input. Elements are discovered by
 * their `data-elem` attributes.
 */
interface ComboboxElements extends ElemsRecord {
    field: HTMLElement;
    input: HTMLInputElement;
}

export type { ComboboxElements };
