import type { GisTools } from './gisTools.ts';

let gisToolsInstance: GisTools | null = null;
let pendingGisToolsPromise: Promise<GisTools> | null = null;

/** Single lazy-loaded provider for GisTools; currently it returns Turf-backed tools. */
async function getGisTools(): Promise<GisTools> {
    if (gisToolsInstance) {
        return gisToolsInstance;
    }

    if (!pendingGisToolsPromise) {
        pendingGisToolsPromise = import('./turfGisTools.ts')
            .then(({ TurfGisTools }) => {
                gisToolsInstance = new TurfGisTools();
                return gisToolsInstance;
            })
            .catch((error: unknown) => {
                pendingGisToolsPromise = null;
                throw error;
            });
    }

    return pendingGisToolsPromise;
}

export { getGisTools };
