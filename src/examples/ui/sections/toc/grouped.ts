import '../../shared/demo.css';
import '../../shared/layout.css';
import './toc.css';
import { seeFiles } from '../../shared';
import { BADGES, LAYERS } from './toc.constants';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import { Button } from '@/ui/buttons';
import { Toc } from '@/widgets/toc';
import type {
    TocBadgeClickDetail,
    TocOrderChangeDetail,
    TocVisibleChangeDetail,
} from '@/widgets/toc';

interface TocGroupedExampleElements extends ElemsRecord {
    toc: Toc;
    visible: HTMLElement;
    order: HTMLElement;
    badge: HTMLElement;
    fail: Button;
    flip: Button;
    read: Button;
    state: HTMLElement;
}

/**
 * Layers in groups, with what the page does with the toc. The toc and the
 * buttons are in the markup; the items are set in `afterRender()`.
 */
class TocGroupedExample extends WebComponent<TocGroupedExampleElements> {
    static readonly tagName: string = 'toc-grouped-example';
    static readonly rootClass: RootClasses = [
        'ui-example',
        'toc-grouped-example',
    ];
    static readonly examplePath: string =
        'src/examples/ui/sections/toc/grouped.ts';

    #roadsFailed = false;

    afterRender(): void {
        const { toc, fail, flip, read } = this.elems;

        toc.items = LAYERS;

        toc.addEventListener('visiblechange', this.#onVisibleChange);
        toc.addEventListener('orderchange', this.#onOrderChange);
        toc.addEventListener('badgeclick', this.#onBadgeClick);
        fail.addEventListener('click', this.#onFailClick);
        flip.addEventListener('click', this.#onFlipClick);
        read.addEventListener('click', this.#onReadClick);
    }

    html(): string {
        const { tagName: toc } = Toc;
        const { tagName: button } = Button;

        return `
            ${seeFiles(TocGroupedExample.examplePath)}
            <div class="demo toc-demo">
                <${toc} data-elem="toc"></${toc}>

                <!-- What the user does: the page shows or hides the
                     layer, or draws the layers in the order it is told.
                     Here it only says so. -->
                <small data-elem="visible">Turn a layer on or off.</small>
                <small data-elem="order">Move a layer or a group.</small>
                <small data-elem="badge">Press the funnel of Boundaries.</small>

                <!-- The page changes a layer. None of this dispatches an
                     event. Reading \`items\` gives the list as it is now:
                     the order, what is on, what is disabled, its badges and
                     what is open. -->
                <div class="row">
                    <${button} text="Roads fails to load" data-elem="fail"></${button}>
                    <${button} text="Turn Water on or off" data-elem="flip"></${button}>
                    <${button} text="Read the list" data-elem="read"></${button}>
                </div>
                <pre class="toc-state" data-elem="state"></pre>
            </div>
        `;
    }

    #onVisibleChange = (event: Event): void => {
        const { id, visible: on } = (
            event as CustomEvent<TocVisibleChangeDetail>
        ).detail;
        this.elems.visible.textContent = `visiblechange: ${id} is ${on ? 'on' : 'off'}`;
    };

    #onOrderChange = (event: Event): void => {
        const { toc, order } = this.elems;

        const detail = (event as CustomEvent<TocOrderChangeDetail>).detail;
        const place = detail.parentId ?? 'the top';
        order.textContent = `orderchange: ${detail.id} is at ${detail.index} in ${place}. The layers, from the top (toc.order): ${toc.order.join(', ')}`;
    };

    /** A badge that is clickable was pressed: the toc says which, and the page decides what it means. */
    #onBadgeClick = (event: Event): void => {
        const { id, badgeId } = (event as CustomEvent<TocBadgeClickDetail>)
            .detail;
        this.elems.badge.textContent = `badgeclick: the badge ${badgeId} of ${id}`;
    };

    #onFailClick = (): void => {
        const { toc, fail } = this.elems;

        this.#roadsFailed = !this.#roadsFailed;
        // A layer that failed cannot be changed, and says why.
        toc.setDisabled('roads', this.#roadsFailed);
        if (this.#roadsFailed) toc.setBadge('roads', BADGES.failed);
        else toc.removeBadge('roads', BADGES.failed.id);
        fail.text = this.#roadsFailed ? 'Roads loads' : 'Roads fails to load';
    };

    #onFlipClick = (): void => {
        const { toc } = this.elems;

        // `items` has what the toc shows now: the user may have changed it.
        const water = toc.items.find((item) => item.id === 'water');
        if (water && 'visible' in water) {
            toc.setVisible('water', !water.visible);
        }
    };

    #onReadClick = (): void => {
        const { toc, state } = this.elems;

        state.textContent = JSON.stringify(toc.items, null, 1);
    };
}

customElements.define(TocGroupedExample.tagName, TocGroupedExample);

export { TocGroupedExample };
