import { vi } from 'vitest';

/**
 * jsdom has no `ResizeObserver`, which OpenLayers uses as soon as it makes a
 * map. This one does nothing: a test that needs the size of the map to change
 * sets it on the map. Undo it with `vi.unstubAllGlobals()`.
 */
const stubResizeObserver = (): void => {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe(): void {}
            unobserve(): void {}
            disconnect(): void {}
        }
    );
};

export { stubResizeObserver };
