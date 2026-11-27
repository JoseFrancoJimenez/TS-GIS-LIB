import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// The browser serves the demo pages under src/examples (multi-page app).
export default defineConfig({
    root: r('./src/examples'),
    publicDir: r('./public'),
    // Keep the cache in the project's node_modules, not under the `root`.
    cacheDir: r('./node_modules/.vite'),
    resolve: {
        alias: { '@': r('./src') },
    },
    server: {
        open: true,
    },
    build: {
        outDir: r('./dist'),
        emptyOutDir: true,
        rollupOptions: {
            input: {
                main: r('./src/examples/index.html'),
                app: r('./src/examples/app/index.html'),
                ui: r('./src/examples/ui/index.html'),
            },
        },
    },
    test: {
        root: r('./'),
        include: ['src/tests/**/*.test.ts'],
    },
});
