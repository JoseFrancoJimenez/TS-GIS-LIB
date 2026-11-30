import { captioned, pair } from '../../shared/pair';
import type { ExampleSection } from '../section.types';
import { mapTools } from './map-tools';
import { sizes } from './sizes';

/**
 * Two examples side by side, each on a map shell (with no map) that the page
 * can resize. A toolbox is a toolbar and ONE panel that shows its active tool;
 * unlike the toolbar section, where the page makes a panel for every tool and
 * wires each one, the toolbox keeps the panel and places it beside the toolbar.
 * The first example is in `map-tools.ts`, the second in `sizes.ts`.
 */
const toolboxSection: ExampleSection = {
    id: 'toolbox',
    title: 'Toolbox',
    sourcePath: 'src/ui/toolbox/toolbox.ts',
    description:
        'A toolbar and ONE panel that shows its active tool: unlike the Toolbar above, where the page makes a panel for every tool and wires each one, the toolbox keeps the panel, changes what it shows, and places it beside the toolbar. Click the active tool, the close button or press Escape to close it. In Map tools, the notes keep what you type while another tool is open, the wide tool has a wider panel, and Home is an action: it opens no panel; the toolbox on the right is horizontal and opens below. Sizes has five tools with different contents: each has its own width and max-height in CSS, picked with the toolbox’s active attribute (the note inside it says which), and a content taller than its max-height scrolls. Drag the corner of a box to resize it.',
    render(container) {
        container.append(
            pair(
                captioned('Map tools', mapTools()),
                captioned('Sizes', sizes())
            )
        );
    },
};

export { toolboxSection };
