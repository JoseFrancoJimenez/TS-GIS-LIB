/** Returned by `on()`. Call `remove()` to unsubscribe without holding a handler reference. */
interface Subscription {
    remove(): void;
}

/** Consumer-side contract: subscribe and unsubscribe. Emitting is intentionally internal to the emitter. */
interface IEvented<TEvents extends object = Record<string, object>> {
    on<K extends keyof TEvents & string>(
        event: K,
        handler: (payload: TEvents[K]) => void
    ): Subscription;
    /**
     * Subscribe to an event exactly once. The handler is automatically removed after the first fire.
     * To cancel before the event fires, call `Subscription.remove()` on the returned value.
     * Calling `off(event, handler)` will NOT cancel a once() subscription.
     */
    once<K extends keyof TEvents & string>(
        event: K,
        handler: (payload: TEvents[K]) => void
    ): Subscription;
}

/**
 * Generic event emitter. Extend this class and declare a typed event map.
 * `emit` and `off` are protected — only the subclass fires events or removes handlers; consumers use `on`/`once`.
 *
 * ```ts
 * interface MyEvents { 'change:name': { name: string }; }
 * class MyClass extends Evented<MyEvents> {}
 * ```
 */
class Evented<
    TEvents extends object = Record<string, object>,
> implements IEvented<TEvents> {
    /** Internal event registry keyed by event name. */
    readonly #handlers = new Map<string, Array<(payload: unknown) => void>>();

    /**
     * Register a handler for every future emission of the given event.
     * @param event Event name to subscribe to.
     * @param handler Callback to run each time the event is emitted.
     * @returns A subscription that removes this handler when `remove()` is called.
     */
    on<K extends keyof TEvents & string>(
        event: K,
        handler: (payload: TEvents[K]) => void
    ): Subscription {
        if (!this.#handlers.has(event)) this.#handlers.set(event, []);
        this.#handlers.get(event)!.push(handler as (payload: unknown) => void);
        return { remove: () => this.off(event, handler) };
    }

    /**
     * Register a handler that is removed automatically after the first emission.
     * @param event Event name to subscribe to.
     * @param handler Callback to run when the event first fires.
     * @returns A subscription that cancels the one-time listener before it fires.
     */
    once<K extends keyof TEvents & string>(
        event: K,
        handler: (payload: TEvents[K]) => void
    ): Subscription {
        const sub = this.on(event, (payload) => {
            handler(payload);
            sub.remove();
        });
        return sub;
    }

    /**
     * Remove a previously registered handler for the given event.
     * @param event Event name the handler was registered against.
     * @param handler Handler instance to remove.
     */
    protected off<K extends keyof TEvents & string>(
        event: K,
        handler: (payload: TEvents[K]) => void
    ): void {
        const handlers = this.#handlers.get(event);
        if (!handlers) return;
        const filtered = handlers.filter((h) => h !== handler);
        if (filtered.length) this.#handlers.set(event, filtered);
        else this.#handlers.delete(event);
    }

    /**
     * Notify current subscribers with the provided event payload.
     * @param event Event name to emit.
     * @param data Payload to pass to subscribed handlers.
     */
    protected emit<K extends keyof TEvents & string>(
        event: K,
        data: TEvents[K]
    ): void {
        this.#handlers
            .get(event)
            ?.slice()
            .forEach((h) => h(data));
    }
}

export { Evented };
export type { IEvented, Subscription };
