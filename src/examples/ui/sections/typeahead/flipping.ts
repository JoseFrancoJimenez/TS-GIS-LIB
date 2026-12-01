import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { findLayers } from './find-layers';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Typeahead } from '@/ui/typeahead';

interface TypeaheadFlippingExampleElements extends ElemsRecord {
    typeahead: Typeahead<string>;
}

/**
 * A typeahead whose list opens above it when there is no room under it. The
 * typeahead is in the markup, with its attributes; its `source` is set in
 * `afterRender()`.
 */
class TypeaheadFlippingExample extends WebComponent<TypeaheadFlippingExampleElements> {
    static readonly tagName: string = 'typeahead-flipping-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'typeahead-flipping-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/typeahead/flipping.ts';

    afterRender(): void {
        this.elems.typeahead.source = findLayers;
    }

    html(): string {
        const { tagName: typeahead } = Typeahead;

        return `
            ${seeFiles(TypeaheadFlippingExample.examplePath)}
            <div class="demo">
                <!-- \`flip\` is off by default: the list is under the field,
                     whatever room there is. On (the \`flip\` attribute or
                     property), with no room under the field and room above
                     it, the list opens above it. -->
                <${typeahead}
                    label="Layer"
                    placeholder="Search a layer"
                    debounce="0"
                    min-length="0"
                    flip
                    data-elem="typeahead"
                ></${typeahead}>
            </div>
        `;
    }
}

customElements.define(
    TypeaheadFlippingExample.tagName,
    TypeaheadFlippingExample
);

export { TypeaheadFlippingExample };
