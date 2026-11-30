import '../../shared/layout.css';
import '../../shared/map-demo.css';
import './problems.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Pill } from '@/ui/pill';

interface PillProblemsExampleElements extends ElemsRecord {
    problems: Pill;
    list: HTMLElement;
    add: Button;
    clear: Button;
}

/**
 * A list of problems that the page shows when there is one, in a box that
 * stands in for the map, with the buttons that add a problem and clear them. The
 * pill and the buttons are in the markup, with the list as the pill's child.
 */
class PillProblemsExample extends WebComponent<PillProblemsExampleElements> {
    static readonly tagName: string = 'pill-problems-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'pill-problems-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/pill/problems.ts';

    /** The buttons add a problem, and clear them. */
    afterRender(): void {
        const { add, clear } = this.elems;

        add.addEventListener('click', this.#onAddClick);
        clear.addEventListener('click', this.#onClearClick);
    }

    html(): string {
        const { tagName: button } = Button;
        const { tagName: pill } = Pill;

        return `
            ${seeFiles(PillProblemsExample.examplePath)}
            <div class="map-demo">
                <!-- A list of problems, with nothing to show yet: the page
                     hides the whole pill with \`hidden\`. In a map, a pill
                     floats over it: placed against a corner of the map, with
                     \`stretch\` as its most, which is the room it has left to
                     the edge of the map. The list can grow, and past that
                     room it scrolls while the × stays. (The box is the map
                     here.) The map's corners keep a margin from its edge: so
                     does this. See problems.css. -->
                <${pill}
                    text="Problems"
                    expand-label="Show the problems"
                    collapse-label="Hide the problems"
                    hidden
                    data-elem="problems"
                >
                    <ul data-elem="list"></ul>
                </${pill}>
            </div>

            <div class="row">
                <${button} text="Add a problem" data-elem="add"></${button}>
                <${button} text="Clear the problems" data-elem="clear"></${button}>
            </div>
        `;
    }

    /**
     * A new problem shows the pill and expands it, even if the user had
     * collapsed it. The page does it by setting `hidden` and `expanded`.
     */
    #onAddClick = (): void => {
        const { problems, list } = this.elems;

        const item = document.createElement('li');
        item.textContent = `Layer ${list.children.length + 1} did not load`;
        list.append(item);
        problems.hidden = false;
        problems.expanded = true;
    };

    #onClearClick = (): void => {
        const { problems, list } = this.elems;

        list.replaceChildren();
        problems.hidden = true;
    };
}

customElements.define(PillProblemsExample.tagName, PillProblemsExample);

export { PillProblemsExample };
