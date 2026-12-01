import '../../shared/pair.css';
import { TocFlatExample } from './flat';
import { TocGroupedExample } from './grouped';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Two tables of contents: layers in groups, with what the page does with the
 * toc; and a plain list in Spanish with a layer that cannot be changed. Each one
 * is a web component of its own, put in the markup here.
 */
class TocExample extends WebComponent {
    static readonly tagName: string = 'toc-example';
    static readonly rootClass: RootClasses = ['ui-example', 'toc-example'];
    static readonly title: string = 'Table of contents';
    static readonly sourcePath: string = 'src/widgets/toc/toc.ts';
    static readonly examplePath: string = 'src/examples/ui/sections/toc/toc.ts';
    static readonly description: string =
        'A list of layers that the user turns on and off and reorders, in groups if there are any. It knows nothing about the map: it tells the page what the user does, and the page does the rest (the lines under the list show what it heard). Each row has, at the end, a handle and two buttons. An item only moves inside its group, never into another one or out of its own: drag the handle with the pointer to put it before or after its siblings (a line shows where; a group moves with what it holds; Escape cancels). The two buttons, up and down, do the same one place at a time, and they are what the keyboard uses. The line under the list also shows the order of the layers, from the top, which is what a map needs to stack them. The buttons under the list are the page: it disables a layer (as if it had failed to load), turns another one on and off by itself, which dispatches nothing, and reads the list as it is now. A layer can have an icon, before its switch, that says what kind of layer it is: every layer of both lists has one. It can also have badges, after its switch, any number of them: marks that the page puts with an icon, its own words for it and a colour, such as that the layer is filtered or that its data is old (the first layer has two, and Roads gets another when it fails to load). The toc does not know what they mean. A badge can be pressed if it says it is clickable (the funnel of the first layer is): it is a button, and the toc only tells the page which badge of which layer was pressed (the line under the list shows it), because what that means is up to the page.';

    html(): string {
        const { tagName: grouped } = TocGroupedExample;
        const { tagName: flat } = TocFlatExample;

        return `
            <div class="pair">
                <div>
                    <small>Icons, groups, a layer that is off, a group closed.</small>
                    <${grouped}></${grouped}>
                </div>

                <div>
                    <small>No groups, in Spanish, with a layer that cannot be changed.</small>
                    <${flat}></${flat}>
                </div>
            </div>
        `;
    }
}

customElements.define(TocExample.tagName, TocExample);

export { TocExample };
