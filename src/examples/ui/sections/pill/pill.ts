import '../../shared/layout.css';
import '../../shared/map-demo.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Pill } from '@/ui/pill';

interface PillExampleElements extends ElemsRecord {
    problems: Pill;
    list: HTMLElement;
    add: Button;
    clear: Button;
}

/**
 * Two pills in boxes that stand in for the map: a notice that starts expanded,
 * and a list of problems that the page shows when there is one. The pills are
 * in the markup, with their content as their children.
 */
class PillExample extends WebComponent<PillExampleElements> {
    static readonly tagName: string = 'pill-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Pill';
    static readonly sourcePath: string = 'src/ui/pill/pill.ts';
    static readonly description: string =
        'A box that collapses into a small round button and expands back: the × collapses it, the pill expands it. The first one is a notice that starts expanded. The second starts hidden: the page shows it and reopens it when a problem is added, because that rule is the page’s, not the pill’s. The list has a maximum height: past it, it scrolls. Drag the corner of a box to resize it.';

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
            <div class="row row-start">
                <div class="map-demo map-demo-centered">
                    <!-- A notice. \`expanded\` is the state: without it the pill
                         starts collapsed. \`text\` is what the pill says; the two
                         labels are the names a screen reader announces for the
                         buttons. The content is whatever is added to it. -->
                    <${pill}
                        text="Data accuracy"
                        expand-label="Show the data accuracy notice"
                        collapse-label="Hide the data accuracy notice"
                        expanded
                    >
                        <p style="margin: 0">
                            Locations and coverage areas are meant for planning and may not be exact.
                        </p>
                    </${pill}>
                </div>

                <div class="map-demo">
                    <!-- A list of problems, with nothing to show yet: the page
                         hides the whole pill with \`hidden\`. In a map, a pill
                         floats over it: placed against a corner of the map, with
                         \`stretch\` as its most, which is the room it has left to
                         the edge of the map. The list can grow, and past that
                         room it scrolls while the × stays. (The box is the map
                         here.) The map's corners keep a margin from its edge: so
                         does this. -->
                    <${pill}
                        text="Problems"
                        expand-label="Show the problems"
                        collapse-label="Hide the problems"
                        hidden
                        style="
                            position: absolute;
                            top: 0.5rem;
                            left: 0.5rem;
                            margin-bottom: 0.5rem;
                            --pill-max-width: stretch;
                            --pill-max-height: stretch;
                        "
                        data-elem="problems"
                    >
                        <ul style="margin: 0; padding-left: 1.25rem" data-elem="list"></ul>
                    </${pill}>
                </div>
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

customElements.define(PillExample.tagName, PillExample);

export { PillExample };
