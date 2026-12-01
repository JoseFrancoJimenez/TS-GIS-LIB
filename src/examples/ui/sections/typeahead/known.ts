import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { findLayers } from './find-layers';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Typeahead } from '@/ui/typeahead';
import type { TypeaheadValueChangeDetail } from '@/ui/typeahead';

interface TypeaheadKnownExampleElements extends ElemsRecord {
    typeahead: Typeahead<string>;
    note: HTMLElement;
}

/**
 * Data the page has, shown on the focus. The typeahead is in the markup, with
 * its attributes; its `source` is set in `afterRender()`.
 */
class TypeaheadKnownExample extends WebComponent<TypeaheadKnownExampleElements> {
    static readonly tagName: string = 'typeahead-known-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'typeahead-known-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/typeahead/known.ts';

    afterRender(): void {
        const { typeahead } = this.elems;

        typeahead.source = findLayers;
        typeahead.addEventListener('valuechange', this.#onValueChange);
    }

    html(): string {
        const { tagName: typeahead } = Typeahead;

        return `
            ${seeFiles(TypeaheadKnownExample.examplePath)}
            <div class="demo">
                <!-- Data the page has: strings. \`source\` is an async
                     function that filters the list. With \`debounce="0"\`
                     it does not wait for the user to stop typing, and with
                     a \`min-length\` of 0 the list opens on the focus with
                     everything. -->
                <${typeahead}
                    label="Layer"
                    placeholder="Search a layer"
                    debounce="0"
                    min-length="0"
                    data-elem="typeahead"
                ></${typeahead}>
                <small data-elem="note">Nothing picked yet.</small>
            </div>
        `;
    }

    #onValueChange = (event: Event): void => {
        const { value } = (
            event as CustomEvent<TypeaheadValueChangeDetail<string>>
        ).detail;
        this.elems.note.textContent = `valuechange: ${value}`;
    };
}

customElements.define(TypeaheadKnownExample.tagName, TypeaheadKnownExample);

export { TypeaheadKnownExample };
