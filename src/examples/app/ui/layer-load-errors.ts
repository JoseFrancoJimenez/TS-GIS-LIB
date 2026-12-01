import './layer-load-errors.css';
import { TEXTS } from './layer-load-errors.constants';
import { AppState } from '../state';
import type { State } from '../state';
import { WebComponent } from '@/components';
import type { ElemsRecord, RootClasses } from '@/components';
import type { LayerLoadError, LibMap } from '@/components/mapping';
import { Pill } from '@/ui/pill';
import { generateId } from '@/utils/core';

interface LayerLoadErrorsElements extends ElemsRecord {
    pill: Pill;
    list: HTMLUListElement;
    status: HTMLElement;
}

/**
 * The layers of the map that did not load, in a pill: it is hidden while all
 * of them load, and shows a list when one does not, with what to do. A layer
 * that fails when there was none expands the pill, even if the user had
 * collapsed it; the user collapses it to a round button (the pill's) and it
 * comes back by itself only for a failure that is new. It says each new
 * failure to a screen reader.
 *
 * It follows what the map says (`layerLoadErrorsChanged`) and names a layer as
 * the state does (its label). It is only for this app, so it is not in the
 * library: it is a `Pill` of the library with the list, the texts and the rules
 * of this app.
 *
 * The page connects it with `connect()`, once, as it makes it.
 */
class LayerLoadErrors extends WebComponent<LayerLoadErrorsElements> {
    static readonly tagName: string = 'layer-load-errors';
    static readonly rootClass: RootClasses = 'layer-load-errors';

    #state: State = AppState;
    #headingId = generateId('layer-load-errors-heading');
    /** The layers that are failing now, to tell which failure is new. */
    #failing = new Set<string>();

    /** Shows the layers that fail now and follows the map. */
    connect(map: LibMap, state: State = AppState): void {
        this.#state = state;

        this.#show(map.getLayerLoadErrors());
        map.on('layerLoadErrorsChanged', this.#onErrorsChanged);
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
    #show(errors: readonly LayerLoadError[]): void {
        this.whenRendered(() => {
            const { pill, list, status } = this.elems;

            const ids = errors.map(({ layerId }) => layerId);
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
        item.textContent = this.#message(layerId);
        return item;
    }

    /** What it says of a layer: by its label in the state, or by its id. */
    #message(layerId: string): string {
        const label = this.#state.getLayers().get(layerId)?.label ?? layerId;
        return TEXTS.failed(label);
    }

    #onErrorsChanged = (payload: object): void => {
        this.#show((payload as { errors: LayerLoadError[] }).errors);
    };
}

customElements.define(LayerLoadErrors.tagName, LayerLoadErrors);

export { LayerLoadErrors };
