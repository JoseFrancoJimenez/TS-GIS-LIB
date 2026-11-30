import '../../shared/pair.css';
import { ToolboxMapToolsExample } from './map-tools';
import { ToolboxSizesExample } from './sizes';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Two examples side by side, each on a map shell (with no map) that the page
 * can resize. A toolbox is a toolbar and ONE panel that shows its active tool;
 * unlike the toolbar example, where the page makes a panel for every tool and
 * wires each one, the toolbox keeps the panel and places it beside the toolbar.
 * The first example is in `map-tools.ts`, the second in `sizes.ts`: they are
 * web components of their own, put in the markup here.
 */
class ToolboxExample extends WebComponent {
    static readonly tagName: string = 'toolbox-example';
    static readonly rootClass: RootClasses = ['ui-example', 'toolbox-example'];
    static readonly title: string = 'Toolbox';
    static readonly sourcePath: string = 'src/ui/toolbox/toolbox.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/toolbox/toolbox.ts';
    static readonly description: string =
        'A toolbar and ONE panel that shows its active tool: unlike the Toolbar above, where the page makes a panel for every tool and wires each one, the toolbox keeps the panel, changes what it shows, and places it beside the toolbar. Click the active tool, the close button or press Escape to close it. In Map tools, the notes keep what you type while another tool is open, the wide tool has a wider panel, and Home is an action: it opens no panel; the toolbox on the right is horizontal and opens below. Sizes has five tools with different contents: each has its own width and max-height in CSS, picked with the toolbox’s active attribute (the note inside it says which), and a content taller than its max-height scrolls. Drag the corner of a box to resize it.';

    html(): string {
        const { tagName: mapTools } = ToolboxMapToolsExample;
        const { tagName: sizes } = ToolboxSizesExample;

        return `
            <div class="pair">
                <div>
                    <small>Map tools</small>
                    <${mapTools}></${mapTools}>
                </div>

                <div>
                    <small>Sizes</small>
                    <${sizes}></${sizes}>
                </div>
            </div>
        `;
    }
}

customElements.define(ToolboxExample.tagName, ToolboxExample);

export { ToolboxExample };
