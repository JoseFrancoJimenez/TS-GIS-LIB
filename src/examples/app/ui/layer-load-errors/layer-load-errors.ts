import './layer-load-errors.css';
import { RETRY_ICON, TEXTS } from './layer-load-errors.constants';
import { AppState } from '../../state';
import type { State } from '../../state';
import type { LayerLoadErrorsElements } from './layer-load-errors.types';
import { WebComponent } from '@/components';
import type { RootClasses, Subscription } from '@/components';
import { Button } from '@/ui/buttons';
import { Pill } from '@/ui/pill';
import { generateId } from '@/utils/core';

/**
 * The layers of the map that did not load, in a pill: it is hidden while all
 * of them load, and shows a list when one does not, with a button for each to
 * ask for it to be loaded again (`retryLayer()` of the state). A layer
 * that fails when there was none expands the pill, even if the user had
 * collapsed it; the user collapses it to a round button (the pill's) and it
 * comes back by itself only for a failure that is new. It says each new
 * failure to a screen reader.
 *
 * It knows the layers that failed from the state (`layerFailedChanged`), and
 * names a layer as the state does (its label). It knows nothing of the map: the
 * state tells whoever draws the layers to retry. A layer that loads after the
 * retry goes from the
 * list by itself, as one that loads at any other time; one that fails again
 * stays in it. It is only for this app, so it is not in the
 * library: it is a `Pill` of the library with the list, the texts and the rules
 * of this app.
 *
 * - `showLayer(id)` takes the user to the line of a layer, as if they had gone
 *   there: it opens the pill if it was collapsed and gives the focus to the
 *   button that tries the layer again.
 *
 * It follows the state while it is in the page. The state is the one of the app
 * (`AppState`) unless the page gives another, before the pill is in the page.
 */
class LayerLoadErrors extends WebComponent<LayerLoadErrorsElements> {
    static readonly tagName: string = 'layer-load-errors';
    static readonly rootClass: RootClasses = 'layer-load-errors';

    /** The state it shows and tells. Set it before the pill is in the page. */
    state: State = AppState;

    #subscriptions: Subscription[] = [];
    #headingId = generateId('layer-load-errors-heading');
    /** The layers that are failing now, to tell which failure is new. */
    #failing = new Set<string>();

    /** Shows the layers that fail now and follows the state. */
    override connectedCallback(): void {
        super.connectedCallback();
        this.#show(this.state.getFailedLayers());

        this.#subscriptions = [
            this.state.on('layerFailedChanged', this.#onFailedChanged),
        ];
    }

    /** It has no use for what the state says once it is out of the page. */
    disconnectedCallback(): void {
        this.#subscriptions.forEach((subscription) => subscription.remove());
        this.#subscriptions = [];
    }

    /**
     * Takes the user to the line of a layer that did not load: the pill opens
     * if it was collapsed, and the button that tries that layer again has the
     * focus. The page does it when the user asks about a layer (the mark that
     * says it could not load). It does nothing for a layer that loads.
     */
    showLayer(layerId: string): void {
        this.whenRendered(() => {
            const { pill, list } = this.elems;
            const line = [...list.children].find(
                (item) => (item as HTMLElement).dataset.layerId === layerId
            );
            if (!line) return;

            pill.expanded = true;
            line.querySelector<Button>('.layer-load-errors__retry')?.focus();
        });
    }

    html(): string {
        const { tagName: pill } = Pill;

        return `
            <${pill}
                class="layer-load-errors__pill"
                text="${TEXTS.pillText}"
                expand-label="${TEXTS.expandLabel}"
                collapse-label="${TEXTS.collapseLabel}"
                hidden
                data-elem="pill"
            >
                <div role="region" aria-labelledby="${this.#headingId}">
                    <h2 id="${this.#headingId}" class="layer-load-errors__heading">
                        ${TEXTS.heading}
                    </h2>
                    <ul class="layer-load-errors__list" data-elem="list"></ul>
                </div>
            </${pill}>

            <div
                class="layer-load-errors__status"
                role="status"
                aria-live="polite"
                aria-atomic="true"
                data-elem="status"
            ></div>
        `;
    }

    /**
     * The list is the layers that fail, and the pill is there only if there is
     * one. A failure that is new expands the pill and is said to a screen
     * reader; one that goes (the layer loaded) is not said.
     */
    #show(ids: readonly string[]): void {
        this.whenRendered(() => {
            const { pill, list, status } = this.elems;

            const [newest] = ids.filter((id) => !this.#failing.has(id));
            this.#failing = new Set(ids);

            list.replaceChildren(...ids.map((id) => this.#buildItem(id)));
            pill.hidden = ids.length === 0;
            if (newest !== undefined) pill.expanded = true;
            status.textContent =
                newest === undefined ? '' : this.#message(newest);
        });
    }

    #buildItem(layerId: string): HTMLLIElement {
        const item = document.createElement('li');
        item.dataset.layerId = layerId;

        const message = document.createElement('span');
        message.className = 'layer-load-errors__message';
        message.textContent = this.#message(layerId);

        const retry = new Button().configure({
            text: TEXTS.retry,
            icon: RETRY_ICON,
            title: TEXTS.retryTitle(this.#nameOf(layerId)),
        });
        retry.classList.add('layer-load-errors__retry');
        retry.addEventListener('click', () => this.#retry(layerId));

        item.append(message, retry);
        return item;
    }

    /** Asks for the layer to be loaded again. */
    #retry(layerId: string): void {
        this.state.retryLayer(layerId);
    }

    /** A layer by its label in the state. */
    #nameOf(layerId: string): string {
        return this.state.getLayer(layerId).label;
    }

    /** What it says of a layer that did not load. */
    #message(layerId: string): string {
        return TEXTS.failed(this.#nameOf(layerId));
    }

    #onFailedChanged = (): void => {
        this.#show(this.state.getFailedLayers());
    };
}

customElements.define(LayerLoadErrors.tagName, LayerLoadErrors);

export { LayerLoadErrors };
