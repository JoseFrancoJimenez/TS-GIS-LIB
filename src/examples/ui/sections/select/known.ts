import '../../shared/demo.css';
import './known.css';
import { seeFiles } from '../../shared';
import { HEADING_ICONS, KNOWN_ITEMS } from './select.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Select } from '@/ui/combobox';
import type { SelectValueChangeDetail } from '@/ui/combobox';

interface SelectKnownExampleElements extends ElemsRecord {
    select: Select<string>;
    note: HTMLElement;
}

/**
 * Items the page already has, strings. The select is in the markup, with its
 * attributes; the items and how they are drawn are set in `afterRender()`.
 */
class SelectKnownExample extends WebComponent<SelectKnownExampleElements> {
    static readonly tagName: string = 'select-known-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'select-known-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/select/known.ts';

    /** `value` is the picked item and has to be one of the items. */
    afterRender(): void {
        const { select } = this.elems;

        select.items = KNOWN_ITEMS;
        // The headings are not options, only text: they cannot be selected, and
        // the keys skip them. Each one heads a group: the items after it, up to
        // the next heading, are grouped under it for a screen reader.
        select.isItemSelectable = (item) => !(item in HEADING_ICONS);
        // Railways is disabled: it is in the list, dimmed, and the keys stop on
        // it so that a screen reader user finds it, but it cannot be picked.
        select.isItemDisabled = (item) => item === 'Railways';
        select.renderItem = this.#renderItem;
        select.value = 'Rivers';

        // `valuechange` is for what the user does: the value set above did not
        // dispatch it.
        select.addEventListener('valuechange', this.#onValueChange);
    }

    html(): string {
        const { tagName: select } = Select;

        return `
            ${seeFiles(SelectKnownExample.examplePath)}
            <div class="demo">
                <${select} label="Layer" placeholder="Choose a layer" data-elem="select"></${select}>
                <small data-elem="note">The page set Rivers: nothing was dispatched.</small>
            </div>
        `;
    }

    /**
     * The page draws the headings with an icon; the other items are text. (The
     * field shows the text of the value, with `itemLabel`.)
     */
    #renderItem = (item: string): HTMLElement | string => {
        const headingIcon = HEADING_ICONS[item];
        if (!headingIcon) return item;

        const title = document.createElement('span');

        const icon = document.createElement('i');
        icon.className = `fa-solid ${headingIcon} heading-icon`;
        icon.setAttribute('aria-hidden', 'true');

        title.append(icon, item);
        return title;
    };

    #onValueChange = (event: Event): void => {
        const { value } = (
            event as CustomEvent<SelectValueChangeDetail<string>>
        ).detail;
        this.elems.note.textContent = `valuechange: ${value}`;
    };
}

customElements.define(SelectKnownExample.tagName, SelectKnownExample);

export { SelectKnownExample };
