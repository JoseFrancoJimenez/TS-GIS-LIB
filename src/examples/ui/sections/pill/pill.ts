import '../../shared/layout.css';
import { PillNoticeExample } from './notice';
import { PillProblemsExample } from './problems';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';

/**
 * Two pills in boxes that stand in for the map: a notice that starts expanded,
 * and a list of problems that the page shows when there is one. Each one is a
 * web component of its own, put in the markup here.
 */
class PillExample extends WebComponent {
    static readonly tagName: string = 'pill-example';
    static readonly rootClass: RootClasses = ['ui-example', 'pill-example'];
    static readonly title: string = 'Pill';
    static readonly sourcePath: string = 'src/ui/pill/pill.ts';
    static readonly examplePath: string =
        'src/examples/ui/sections/pill/pill.ts';
    static readonly description: string =
        'A box that collapses into a small round button and expands back: the × collapses it, the pill expands it. The first one is a notice that starts expanded. The second starts hidden: the page shows it and reopens it when a problem is added, because that rule is the page’s, not the pill’s. The list has a maximum height: past it, it scrolls. Drag the corner of a box to resize it.';

    html(): string {
        const { tagName: notice } = PillNoticeExample;
        const { tagName: problems } = PillProblemsExample;

        return `
            <div class="row row-start">
                <${notice}></${notice}>
                <${problems}></${problems}>
            </div>
        `;
    }
}

customElements.define(PillExample.tagName, PillExample);

export { PillExample };
