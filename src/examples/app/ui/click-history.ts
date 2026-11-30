import './click-history.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';

interface ClickHistoryElements extends ElemsRecord {
    list: HTMLOListElement;
    placeholder: HTMLLIElement;
}

/**
 * The list the clicks panel shows: the places that were clicked on the map,
 * newest first. It has no limit. It says "No clicks yet" until there is one.
 */
class ClickHistory extends WebComponent<ClickHistoryElements> {
    static readonly tagName: string = 'click-history';
    static readonly rootClass: RootClasses = 'click-history';

    /** Adds a line, newest first. */
    addClick(text: string): void {
        this.whenRendered(() => {
            const { list, placeholder } = this.elems;

            placeholder.remove();
            const item = document.createElement('li');
            item.textContent = text;
            list.prepend(item);
        });
    }

    html(): string {
        return `
            <ol class="clicks-list" data-elem="list">
                <li data-elem="placeholder">No clicks yet</li>
            </ol>
        `;
    }
}

customElements.define(ClickHistory.tagName, ClickHistory);

export { ClickHistory };
