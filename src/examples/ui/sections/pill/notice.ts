import '../../shared/map-demo.css';
import './notice.css';
import { seeFiles } from '../../shared';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Pill } from '@/ui/pill';

/**
 * A notice that starts expanded, in a box that stands in for the map. The pill
 * is in the markup, with its content as its child.
 */
class PillNoticeExample extends WebComponent {
    static readonly tagName: string = 'pill-notice-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'pill-notice-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/pill/notice.ts';

    html(): string {
        const { tagName: pill } = Pill;

        return `
            ${seeFiles(PillNoticeExample.examplePath)}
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
                    <p>
                        Locations and coverage areas are meant for planning and may not be exact.
                    </p>
                </${pill}>
            </div>
        `;
    }
}

customElements.define(PillNoticeExample.tagName, PillNoticeExample);

export { PillNoticeExample };
