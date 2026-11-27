import { Evented } from '@/components';
import { MapUIShell } from '@/ui';

/**
 * Base class for map library wrappers. It owns the `MapUIShell` integration so
 * applications only provide a host element.
 *
 * Implementations only need to bind or release the map canvas through
 * `setTarget`; `mount` takes care of locating or creating the shell.
 */
abstract class BaseLibMap extends Evented {
    #shell: MapUIShell.MapUIShell | null = null;
    #ownsShell = false;

    /**
     * Binds the map canvas to `target`, or releases it when `null`.
     */
    protected abstract setTarget(target: HTMLElement | null): void;

    /**
     * Mounts the map into `target`.
     * - If `target` is a `MapUIShell`, it is used as is.
     * - Otherwise a new `MapUIShell` is created inside `target`.
     *
     * Any previous mount is released first.
     *
     * @param target - A host element, a shell, or a CSS selector resolving to one
     * @throws Error if a selector matches no element, or the host (or shell) is not attached to the DOM
     */
    mount(target: string | HTMLElement): void {
        const host = this.#resolveTarget(target);
        if (!host.isConnected) {
            throw new Error(
                host instanceof MapUIShell.MapUIShell
                    ? 'The MapUIShell renders when it is attached to the DOM: attach it before mount().'
                    : 'Map host must be attached to the DOM before mount().'
            );
        }
        this.unmount();

        if (host instanceof MapUIShell.MapUIShell) {
            this.#shell = host;
            this.#ownsShell = false;
        } else {
            this.#shell = new MapUIShell.MapUIShell();
            this.#ownsShell = true;
            host.appendChild(this.#shell);
        }

        this.setTarget(this.#shell.mapContainer);
    }

    /**
     * Releases the map canvas and detaches the shell. A shell created by `mount`
     * is removed from the DOM; a shell supplied by the caller is left in place.
     */
    unmount(): void {
        const shell = this.#shell;
        if (!shell) return;

        this.setTarget(null);
        if (this.#ownsShell) shell.remove();

        this.#shell = null;
        this.#ownsShell = false;
    }

    /**
     * The shell hosting this map, for adding overlay content.
     *
     * @throws Error if the map has not been mounted
     */
    get shell(): MapUIShell.MapUIShell {
        if (!this.#shell) {
            throw new Error('shell accessed before mount() was called.');
        }
        return this.#shell;
    }

    #resolveTarget(target: string | HTMLElement): HTMLElement {
        if (typeof target !== 'string') return target;

        const element = document.querySelector<HTMLElement>(target);
        if (!element) {
            throw new Error(`Map mount target not found: "${target}".`);
        }
        return element;
    }
}

export { BaseLibMap };
