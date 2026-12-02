import '../../shared/demo.css';
import { seeFiles } from '../../shared';
import { FLIPPING_ITEMS } from './select.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Select } from '@/ui/combobox';

interface SelectFlippingExampleElements extends ElemsRecord {
    select: Select<string>;
}

/**
 * A select whose list opens above it when there is no room under it. The select
 * is in the markup, with its attributes; the items are set in `afterRender()`.
 */
class SelectFlippingExample extends WebComponent<SelectFlippingExampleElements> {
    static readonly tagName: string = 'select-flipping-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'select-flipping-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/select/flipping.ts';

    afterRender(): void {
        this.elems.select.items = FLIPPING_ITEMS;
    }

    html(): string {
        const { tagName: select } = Select;

        return `
            ${seeFiles(SelectFlippingExample.examplePath)}
            <div class="demo">
                <!-- \`flip\` is off by default: the list is under the field,
                     whatever room there is. On (the \`flip\` attribute or
                     property), with no room under the field and room above
                     it, the list opens above it. -->
                <${select} label="Layer" placeholder="Choose a layer" flip data-elem="select"></${select}>
            </div>
        `;
    }
}

customElements.define(SelectFlippingExample.tagName, SelectFlippingExample);

export { SelectFlippingExample };
