import '../../shared/pair.css';
import { SelectFlippingExample } from './flipping';
import { SelectKnownExample } from './known';
import { SelectLayersExample } from './layers';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Three selects: known items, grouped, with a disabled one; objects that the
 * page adds and removes, drawn by the page; and one whose list opens above it
 * when there is no room under it. Each one is a web component of its own, put in
 * the markup here.
 */
class SelectExample extends WebComponent {
    static readonly tagName: string = 'select-example';
    static readonly rootClass: RootClasses = ['ui-example', 'select-example'];
    static readonly title: string = 'Select';
    static readonly sourcePath: string = 'src/ui/combobox/select/select.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/select/select.ts';
    static readonly description: string =
        'A field that shows the item that was picked and opens the list of the items there are. It is a text field that cannot be typed in, with a dropdown under it: it knows its items and does not filter them. Click it, or use the arrow keys, Enter or Space, to open it; the arrows move, Enter or a click pick, Escape closes. The first one has a value from the start, two headings, drawn with an icon, that group the items (text that cannot be selected, which the keys skip) and a disabled item (dimmed: the keys stop on it, but it cannot be picked). In the second the page adds and removes items (a removed one goes back to the layers it can add), and says how the list draws each one. The select tells the page when the user picks another item, but not when the page itself changes the value or the items. The list is under the field, even if it does not fit there; with the flip attribute (or property), as in the third one, when there is no room under the field for the list and there is above it, it opens above it (scroll the page until the field is near the bottom of the window to see it).';

    html(): string {
        const { tagName: known } = SelectKnownExample;
        const { tagName: layers } = SelectLayersExample;
        const { tagName: flipping } = SelectFlippingExample;

        return `
            <div class="pair">
                <div>
                    <small>Known items, grouped, with a disabled one.</small>
                    <${known}></${known}>
                </div>

                <div>
                    <small>Items added and removed, drawn by the page.</small>
                    <${layers}></${layers}>
                </div>
            </div>

            <div class="pair">
                <div>
                    <small>Above the field when there is no room under it: flip is on.</small>
                    <${flipping}></${flipping}>
                </div>
            </div>
        `;
    }
}

customElements.define(SelectExample.tagName, SelectExample);

export { SelectExample };
