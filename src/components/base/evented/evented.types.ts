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

export type { Subscription, IEvented };
