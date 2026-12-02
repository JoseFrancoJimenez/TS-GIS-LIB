import '../../shared/pair.css';
import { TypeaheadFlippingExample } from './flipping';
import { TypeaheadKnownExample } from './known';
import { TypeaheadPlacesExample } from './places';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Three typeaheads: data the page has, shown on the focus; data that takes
 * time, drawn by the page; and one whose list opens above it when there is no
 * room under it. Each one is a web component of its own, put in the markup
 * here.
 */
class TypeaheadExample extends WebComponent {
    static readonly tagName: string = 'typeahead-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'typeahead-example',
    ];
    static readonly title: string = 'Typeahead';
    static readonly sourcePath: string =
        'src/ui/combobox/typeahead/typeahead.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/typeahead/typeahead.ts';
    static readonly description: string =
        'A text field that suggests items as the user types. It is a dropdown under an input: the page gives it a source, a function from what was typed to a promise of the items, and the typeahead does the rest. It always returns a promise, so data the page already has (an async function that filters a list) and data that has to be asked for are used alike. The arrows move through the suggestions, Enter or a click pick, Escape closes. The first one has the data already, so it does not wait and shows everything when the field gets the focus. In the second the answer takes time: the list says it is searching, the request of an older text is cancelled through the signal the source receives (the line under the field counts them; shorter texts answer slower here, to give it time to be cancelled), and the answer of an older text never replaces a newer one even when the source ignores the signal. A failed search (type “fail”) is told apart from one that found nothing (type “zzz”). The typeahead tells the page which item the user picked, and nothing when the page sets the value itself. The list is under the field, even if it does not fit there; with the flip attribute (or property), as in the third one, when there is no room under the field for the list and there is above it, it opens above it (scroll the page until the field is near the bottom of the window to see it).';

    html(): string {
        const { tagName: known } = TypeaheadKnownExample;
        const { tagName: places } = TypeaheadPlacesExample;
        const { tagName: flipping } = TypeaheadFlippingExample;

        return `
            <div class="pair">
                <div>
                    <small>Data the page has, shown on the focus.</small>
                    <${known}></${known}>
                </div>

                <div>
                    <small>Data that takes time, drawn by the page.</small>
                    <${places}></${places}>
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

customElements.define(TypeaheadExample.tagName, TypeaheadExample);

export { TypeaheadExample };
