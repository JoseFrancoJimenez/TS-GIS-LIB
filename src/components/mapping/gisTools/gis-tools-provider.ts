import type { GisTools } from './gis-tools.types';

let gisToolsInstance: GisTools | null = null;
let pendingGisToolsPromise: Promise<GisTools> | null = null;

/** Single lazy-loaded provider for GisTools; currently it returns Turf-backed tools. */
const getGisTools = async (): Promise<GisTools> => {
    if (gisToolsInstance) {
        return gisToolsInstance;
    }

    if (!pendingGisToolsPromise) {
        pendingGisToolsPromise = import('./turf-gis-tools')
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
};

export { getGisTools };
