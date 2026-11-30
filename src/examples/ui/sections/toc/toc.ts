import '../../shared/layout.css';
import '../../shared/pair.css';
import './toc.css';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Toc } from '@/widgets/toc';
import type {
    TocOrderChangeDetail,
    TocVisibleChangeDetail,
} from '@/widgets/toc';

interface TocExampleElements extends ElemsRecord {
    toc: Toc;
    visible: HTMLElement;
    order: HTMLElement;
    fail: Button;
    flip: Button;
    read: Button;
    state: HTMLElement;
    flat: Toc;
}

/**
 * Two tables of contents: layers in groups, with what the page does with the
 * toc; and a plain list in Spanish with a layer that cannot be changed. The
 * tocs and the buttons are in the markup; the items are set in `afterRender()`.
 */
class TocExample extends WebComponent<TocExampleElements> {
    static readonly tagName: string = 'toc-example';
    static readonly rootClass: RootClasses = 'ui-example';
    static readonly title: string = 'Table of contents';
    static readonly sourcePath: string = 'src/widgets/toc/toc.ts';
    static readonly description: string =
        'A list of layers that the user turns on and off and reorders, in groups if there are any. It knows nothing about the map: it tells the page what the user does, and the page does the rest (the lines under the list show what it heard). Each row has, at the end, a handle and two buttons. An item only moves inside its group, never into another one or out of its own: drag the handle with the pointer to put it before or after its siblings (a line shows where; a group moves with what it holds; Escape cancels). The two buttons, up and down, do the same one place at a time, and they are what the keyboard uses. The line under the list also shows the order of the layers, from the top, which is what a map needs to stack them. The buttons under the list are the page: it disables a layer (as if it had failed to load), turns another one on and off by itself, which dispatches nothing, and reads the list as it is now.';

    #roadsFailed = false;

    /** Gives each toc its items, and wires what the page does with them. */
    afterRender(): void {
        this.#setUpGrouped();
        this.#setUpFlat();
    }

    html(): string {
        const { tagName: toc } = Toc;
        const { tagName: button } = Button;

        return `
            <div class="pair">
                <div>
                    <small>Groups, a layer that is off and a group that starts closed.</small>
                    <div class="toc-demo">
                        <${toc} data-elem="toc"></${toc}>

                        <!-- What the user does: the page shows or hides the
                             layer, or draws the layers in the order it is told.
                             Here it only says so. -->
                        <small data-elem="visible">Turn a layer on or off.</small>
                        <small data-elem="order">Move a layer or a group.</small>

                        <!-- The page changes a layer. None of this dispatches an
                             event. Reading \`items\` gives the list as it is now:
                             the order, what is on, what is disabled and what is
                             open. -->
                        <div class="row">
                            <${button} text="Roads fails to load" data-elem="fail"></${button}>
                            <${button} text="Turn Water on or off" data-elem="flip"></${button}>
                            <${button} text="Read the list" data-elem="read"></${button}>
                        </div>
                        <pre class="toc-state" data-elem="state"></pre>
                    </div>
                </div>

                <div>
                    <small>No groups, in Spanish, with a layer that cannot be changed.</small>
                    <div class="toc-demo">
                        <${toc} data-elem="flat"></${toc}>
                    </div>
                </div>
            </div>
        `;
    }

    #setUpGrouped(): void {
        const { toc, visible, order, fail, flip, read, state } = this.elems;

        // The layers and the groups, from the top. A group has `children`.
        // A layer is on unless it says `visible: false`; a group is open
        // unless it says `expanded: false`; the `id` is unique among all.
        toc.items = [
            { id: 'boundaries', label: 'Boundaries' },
            {
                id: 'transport',
                label: 'Transport',
                children: [
                    { id: 'roads', label: 'Roads' },
                    { id: 'railways', label: 'Railways', visible: false },
                    {
                        id: 'public',
                        label: 'Public transport',
                        expanded: false,
                        children: [
                            { id: 'metro', label: 'Metro' },
                            { id: 'tram', label: 'Tram' },
                        ],
                    },
                ],
            },
            { id: 'water', label: 'Water' },
            { id: 'buildings', label: 'Buildings', visible: false },
        ];

        toc.addEventListener('visiblechange', (event) => {
            const { id, visible: on } = (
                event as CustomEvent<TocVisibleChangeDetail>
            ).detail;
            visible.textContent = `visiblechange: ${id} is ${on ? 'on' : 'off'}`;
        });
        toc.addEventListener('orderchange', (event) => {
            const detail = (event as CustomEvent<TocOrderChangeDetail>).detail;
            const place = detail.parentId ?? 'the top';
            order.textContent = `orderchange: ${detail.id} is at ${detail.index} in ${place}. The layers, from the top (toc.order): ${toc.order.join(', ')}`;
        });

        fail.addEventListener('click', () => {
            this.#roadsFailed = !this.#roadsFailed;
            toc.setDisabled('roads', this.#roadsFailed);
            fail.text = this.#roadsFailed
                ? 'Roads loads'
                : 'Roads fails to load';
        });
        flip.addEventListener('click', () => {
            // `items` has what the toc shows now: the user may have changed it.
            const water = toc.items.find((item) => item.id === 'water');
            if (water && 'visible' in water) {
                toc.setVisible('water', !water.visible);
            }
        });
        read.addEventListener('click', () => {
            state.textContent = JSON.stringify(toc.items, null, 1);
        });
    }

    /**
     * With no groups it is a plain list of layers. The texts of the two buttons
     * are properties, as they are in every component.
     */
    #setUpFlat(): void {
        const { flat } = this.elems;

        flat.moveUpLabel = 'Subir';
        flat.moveDownLabel = 'Bajar';
        flat.items = [
            { id: 'roads', label: 'Carreteras' },
            { id: 'rivers', label: 'Ríos', visible: false },
            { id: 'lakes', label: 'Lagos', disabled: true },
        ];
    }
}

customElements.define(TocExample.tagName, TocExample);

export { TocExample };
