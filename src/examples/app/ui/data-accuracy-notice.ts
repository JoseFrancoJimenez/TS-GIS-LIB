import './data-accuracy-notice.css';
import { TEXTS } from './data-accuracy-notice.constants';
import { WebComponent } from '@/components';
import type { RootClasses } from '@/components';
import { Pill } from '@/ui/pill';

/**
 * A notice about the accuracy of the data of the app, in a pill that starts
 * expanded: the user collapses it to a round button, and opens it again from
 * there. It is only for this app, so it is not in the library: it is a `Pill`
 * of the library with the text of this app.
 */
class DataAccuracyNotice extends WebComponent {
    static readonly tagName: string = 'data-accuracy-notice';
    static readonly rootClass: RootClasses = 'data-accuracy-notice';

    html(): string {
        const { tagName: pill } = Pill;

        return `
            <${pill}
                text="${TEXTS.pillText}"
                expand-label="${TEXTS.expandLabel}"
                collapse-label="${TEXTS.collapseLabel}"
                expanded
            >
                <p role="note">${TEXTS.body}</p>
            </${pill}>
        `;
    }
}

customElements.define(DataAccuracyNotice.tagName, DataAccuracyNotice);

export { DataAccuracyNotice };
