/**
 * Base class for web components. `render()` builds the DOM from an HTML string
 * and exposes the elements marked with `data-elem="name"` through `elems`.
 * Elements render only once: once `rendered` is `true`, further `render()`
 * calls are no-ops unless `forceRender` is passed.
 *
 * `beforeRender()` and `afterRender()` are no-op hooks subclasses can override;
 * both only fire when `render()` actually (re)builds the DOM, never on a no-op
 * call. `beforeRender()` runs first, while the previous DOM (if any) is still
 * attached; `afterRender()` runs once `elems` has been (re)populated, and is
 * the natural place to add host classes, sync attribute state into `elems`,
 * and wire up listeners.
 *
 * The component exposes `abortSignal` for registering event listeners and
 * other abortable resources. Subclasses should call `cleanup()` when those
 * resources are no longer needed, such as from `disconnectedCallback()`.
 * If the component renders again after cleanup, a new signal is created
 * automatically.
 *
 * ```typescript
 * interface MyAppElems extends ElemsRecord {
 *   toolbar: HTMLElement;
 * }
 *
 * class MyApp extends WebComponent<MyAppElems> {
 *   connectedCallback() {
 *     this.render(`<div data-elem="toolbar"></div>`);
 *   }
 *
 *   afterRender() {
 *     // this.elems.toolbar is now available
 *   }
 * }
 * ```
 */
class WebComponent<
    T extends Record<string, HTMLElement> = Record<string, HTMLElement>,
> extends HTMLElement {
    #elems: T | null = null;
    #rendered = false;
    #abortController = new AbortController();

    /**
     * Whether `render()` has built the DOM for this instance at least once.
     */
    get rendered(): boolean {
        return this.#rendered;
    }

    /**
     * Map of named child elements, populated by `render()`.
     * Elements must have a `data-elem="name"` attribute to be included.
     */
    get elems(): T {
        if (!this.#elems) {
            throw new Error('elems accessed before render() was called.');
        }
        return this.#elems;
    }

    /**
     * Signal used to associate abortable resources with this component.
     * Pass it to event listeners and other APIs that accept an `AbortSignal`
     * so they can be released together by calling `cleanup()`.
     */
    get abortSignal(): AbortSignal {
        return this.#abortController.signal;
    }

    /**
     * Invalidates the cached element map. Not called automatically; subclasses
     * decide when to clear it (e.g. from `disconnectedCallback()`).
     */
    refreshElems(): void {
        this.#elems = null;
    }

    /**
     * Aborts the current controller, releasing listeners and other abortable
     * resources associated with `abortSignal`. A new controller is created
     * automatically the next time the component renders.
     */
    cleanup(): void {
        this.#abortController.abort();
    }

    /**
     * Called right before the DOM is rebuilt, only when `render()` is about to
     * actually (re)build it (never on a no-op call). Useful for capturing
     * transient state from the current DOM before it is discarded.
     */
    beforeRender(): void {}

    /**
     * Parses `html` into a template, clones it, extracts the `data-elem` map
     * from the detached clone, then attaches the clone to this element.
     *
     * Does nothing if the component already rendered, unless `forceRender`
     * is `true`, in which case the DOM and `elems` are rebuilt from scratch.
     */
    render(html: string, forceRender = false): void {
        if (this.#rendered && !forceRender) return;

        if (this.#abortController.signal.aborted) {
            this.#abortController = new AbortController();
        }

        this.beforeRender();
        const template = document.createElement('template');
        template.innerHTML = html;
        const clone = template.content.cloneNode(true) as DocumentFragment;

        this.#elems = this.#extractElems(clone) as T;
        this.replaceChildren(clone);
        this.#rendered = true;
        this.afterRender();
    }

    /**
     * Called right after the DOM is rebuilt and `elems` is populated, only when
     * `render()` actually (re)built it. The natural place for subclasses to add
     * host classes, sync attribute state into `elems`, and wire up listeners,
     * instead of doing so after calling `render()` in `connectedCallback()`.
     */
    afterRender(): void {}

    /**
     * Discovers all `data-elem` elements within the given detached fragment.
     * Running before the fragment is attached keeps nested components' own
     * `data-elem` markup out of the result, since they haven't rendered yet.
     */
    #extractElems(root: DocumentFragment): Record<string, HTMLElement> {
        const elems: Record<string, HTMLElement> = {};
        const elements = root.querySelectorAll('[data-elem]');

        elements.forEach((element) => {
            const elemName = (element as HTMLElement).dataset.elem;
            if (elemName) {
                elems[elemName] = element as HTMLElement;
            }
        });

        return elems;
    }

    /**
     * Called when the component is inserted into the DOM.
     * Renders the HTML template.
     */
    connectedCallback() {
        this.render(this.html());
    }

    /**
     * Returns the HTML template for the component.
     */
    html() {
        return '';
    }
}

type ElemsRecord = Record<string, HTMLElement>;

export { WebComponent };
export type { ElemsRecord };
