import './web-component.css';
import { BASE_CLASS, WARNINGS } from './web-component.constants';
import type { ComponentProps, RootClasses } from './web-component.types';

/**
 * Base class for web components. `render()` builds the DOM from an HTML string
 * and exposes the elements marked with `data-elem="name"` through `elems`.
 * Elements render only once: once `rendered` is `true`, further `render()`
 * calls are no-ops. Override render() to change this.
 *
 * `beforeRender()` and `afterRender()` are no-op hooks subclasses can override;
 * both fire once, when `render()` builds the DOM. `beforeRender()` runs first,
 * while the host still has its original children; `afterRender()` runs once
 * `elems` is populated, and is the natural place to add host classes, sync
 * attribute state into `elems`, and wire up listeners.
 *
 * Root class: a subclass sets `static readonly rootClass` and `render()` adds
 * it to the host, so styles hang off a class and not off the tag name (a
 * subclass registered under its own tag name is styled the same way). It is a
 * class name, or an array of them: a component that extends another one lists
 * the classes of both, so it is styled by both. A subclass that does not set
 * it gets only the base class.
 *
 * Hiding: every component also gets the class `web-component`, and the base
 * stylesheet uses it to make `hidden` always work (`element.hidden = true`, or
 * the attribute in the markup). A component does not need a `[hidden]` rule of
 * its own, whatever `display` it sets on its host.
 *
 * Disabling: every component has `disabled`, as a property and as an attribute.
 * A disabled component is `inert` as a whole: the browser lets nothing inside it
 * be clicked or focused, and the base stylesheet dims it. What is inside is not
 * touched, so a switch that was disabled by itself is still disabled when the
 * component is enabled again. `inert` follows the property at once, and the
 * attribute (set in the markup or with `setAttribute`) in the next microtask.
 * It also hides the component from assistive technology: a component that is
 * one control (a button, a switch, a field) sets `inertWhenDisabled` to `false`
 * and disables its own native control instead, which is announced as disabled.
 *
 * Slots: elements of the template marked `data-slot` (default slot) or
 * `data-slot="name"` (named slot) receive the host's children. When rendering,
 * every child the host has goes to the slot named by its `slot` attribute, or
 * to the default slot if it has none. A child whose slot does not exist is
 * removed from the DOM, with a warning in development. `addContent()` does the
 * same for content added later. Slots move nodes, so a child ends up inside
 * the slot element, not as a direct child of the host.
 *
 * A method that needs `elems` can wrap its work in `whenRendered()`, so it
 * also works when called before the component is connected.
 *
 * The component exposes `abortSignal` for registering event listeners and
 * other abortable resources. Subclasses should call `cleanup()` when those
 * resources are no longer needed, such as from `disconnectedCallback()`.
 * `abortSignal` always returns a live signal: after `cleanup()` it is a new one.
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
    /** Class, or classes, added to the host when it renders. Empty adds none. */
    static readonly rootClass: RootClasses = '';

    /**
     * Whether `disabled` makes the whole component `inert`. A component that is
     * one control sets it to `false` and disables that control itself.
     */
    static readonly inertWhenDisabled: boolean = true;

    #elems: T | null = null;
    #slots = new Map<string, HTMLElement>();
    #rendered = false;
    #renderQueue: Array<() => void> = [];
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

    /** Whether the component cannot be used: see the class comment. */
    get disabled(): boolean {
        return this.hasAttribute('disabled');
    }

    set disabled(value: boolean) {
        this.toggleAttribute('disabled', value);
        this.#syncInert();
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
     * resources associated with `abortSignal`. `abortSignal` then returns a
     * new signal, so the component can register resources again.
     */
    cleanup(): void {
        this.#abortController.abort();
        this.#abortController = new AbortController();
    }

    /**
     * Adds `node` to the slot with the given name (the default slot when
     * omitted), at the end of its content. Before the component has rendered,
     * it is added on render. If the slot does not exist the node is not added,
     * and a warning is logged in development.
     */
    addContent(node: Node, slot = ''): void {
        this.whenRendered(() => this.#place(node, slot));
    }

    /**
     * Sets several properties at once, in the order of the object, and returns
     * the component: `button.configure({ icon, title })` instead of a line for
     * each. They are the same assignments as `button.icon = icon`, so they work
     * before the component is in the page, a setter runs, and a property that
     * cannot be set (a read-only one) throws. A value that is `undefined` is
     * skipped, so an option that is not there leaves the property as it is;
     * `null` is a value, and is set. The types do not let a name that is not a
     * property through; one that gets through anyway (plain JavaScript) is not
     * set, with a warning in development.
     *
     * Order matters when one property depends on another: set the `items` of a
     * select before its `value`, the `itemLabel` of a typeahead before its
     * `value`.
     */
    configure(props: ComponentProps<this>): this {
        for (const [name, value] of Object.entries(props)) {
            if (value === undefined) continue;

            if (name in this) {
                Object.assign(this, { [name]: value });
            } else if (import.meta.env.DEV) {
                console.warn(WARNINGS.unknownProperty(this.localName, name));
            }
        }
        return this;
    }

    /**
     * Runs `task` now if the component has rendered, or right after its first
     * render (after `afterRender()`) otherwise. Tasks run in call order.
     */
    protected whenRendered(task: () => void): void {
        if (this.#rendered) task();
        else this.#renderQueue.push(task);
    }

    /**
     * Called right before the DOM is built, only when `render()` is about to
     * actually build it (never on a no-op call). Useful for capturing state
     * from the host's original children before they are discarded.
     */
    beforeRender(): void {}

    /**
     * Parses `html` into a template, clones it, extracts the `data-elem` map
     * and the slots from the detached clone, then puts the clone in the host in
     * place of its children, which go to the slots.
     *
     * Does nothing if the component already rendered.
     */
    render(html: string): void {
        if (this.#rendered) return;

        this.beforeRender();
        const template = document.createElement('template');
        template.innerHTML = html;
        const clone = template.content.cloneNode(true) as DocumentFragment;

        this.#elems = this.#extractElems(clone) as T;
        this.#slots = this.#extractSlots(clone);
        const hostChildren = Array.from(this.childNodes);
        this.replaceChildren(clone);
        this.#addRootClasses();
        this.#followDisabled();
        hostChildren.forEach((node) => this.#place(node, this.#slotOf(node)));
        this.#rendered = true;
        this.afterRender();

        const tasks = this.#renderQueue;
        this.#renderQueue = [];
        tasks.forEach((task) => task());
    }

    /**
     * Called right after the DOM is built and `elems` is populated, only when
     * `render()` actually built it. The natural place for subclasses to add
     * host classes, sync attribute state into `elems`, and wire up listeners,
     * instead of doing so after calling `render()` in `connectedCallback()`.
     */
    afterRender(): void {}

    /**
     * Discovers the `data-slot` elements of the detached fragment, by slot
     * name (`''` for the default slot). The first one with a name wins.
     */
    #extractSlots(root: DocumentFragment): Map<string, HTMLElement> {
        const slots = new Map<string, HTMLElement>();
        root.querySelectorAll<HTMLElement>('[data-slot]').forEach((element) => {
            const name = element.dataset.slot ?? '';
            if (!slots.has(name)) slots.set(name, element);
        });
        return slots;
    }

    /** Name of the slot a node asks for through its `slot` attribute. */
    #slotOf(node: Node): string {
        return node instanceof Element ? (node.getAttribute('slot') ?? '') : '';
    }

    /** The classes of the host: the base one, and those of `rootClass`. */
    #addRootClasses(): void {
        const { rootClass } = this.constructor as typeof WebComponent;
        const rootClasses =
            typeof rootClass === 'string' ? [rootClass] : rootClass;
        this.classList.add(BASE_CLASS, ...rootClasses.filter(Boolean));
    }

    /** Whether `disabled` makes this component inert: see `inertWhenDisabled`. */
    #isInertWhenDisabled(): boolean {
        return (this.constructor as typeof WebComponent).inertWhenDisabled;
    }

    /** `inert` is there when `disabled` is. */
    #syncInert = (): void => {
        if (this.#isInertWhenDisabled()) {
            this.toggleAttribute('inert', this.disabled);
        }
    };

    /**
     * Takes the `disabled` that is already there, and watches the attribute
     * from now on: the property is not the only way to change it.
     */
    #followDisabled(): void {
        if (!this.#isInertWhenDisabled()) return;

        this.#syncInert();
        new MutationObserver(this.#syncInert).observe(this, {
            attributes: true,
            attributeFilter: ['disabled'],
        });
    }

    /**
     * Appends `node` to the named slot. Without that slot the node is left out
     * of the DOM; blank text between elements is dropped without a warning.
     */
    #place(node: Node, slot: string): void {
        const target = this.#slots.get(slot);
        if (target) {
            target.append(node);
            return;
        }

        const blankText =
            node.nodeType === Node.TEXT_NODE && !node.textContent?.trim();
        if (!blankText && import.meta.env.DEV) {
            console.warn(WARNINGS.slotNotFound(this.localName, slot, node));
        }
    }

    /**
     * Discovers all `data-elem` elements within the given detached fragment.
     * Running before the fragment is attached keeps nested components' own
     * `data-elem` markup out of the result, since they haven't rendered yet.
     */
    #extractElems(root: DocumentFragment): Record<string, HTMLElement> {
        const elems: Record<string, HTMLElement> = {};

        root.querySelectorAll<HTMLElement>('[data-elem]').forEach((element) => {
            const name = element.dataset.elem;
            if (name) elems[name] = element;
        });

        return elems;
    }

    /**
     * Called when the component is inserted into the DOM.
     * Renders the HTML template.
     */
    connectedCallback(): void {
        this.render(this.html());
    }

    /**
     * Returns the HTML template for the component.
     */
    html(): string {
        throw new Error('html() function not implemented.');
    }
}

export { WebComponent };
