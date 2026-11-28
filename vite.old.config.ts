import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const OLD_ROOT = r('./src/_oldLib/src');

// Every index.html under the old tree, as URLs like /lib/ui/map/.
function findPages(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) findPages(full, out);
        else if (name === 'index.html') {
            const rel = relative(OLD_ROOT, dir).split('\\').join('/');
            out.push(rel ? `/${rel}/` : '/');
        }
    }
    return out;
}

// Vite has no index.html at the root of the old tree, so `/` would be a 404.
// Serve a small list of the pages instead.
const landing = (): Plugin => ({
    name: 'old-lib-landing',
    configureServer(server) {
        server.middlewares.use((req, res, next) => {
            if (req.url !== '/' && req.url !== '/index.html') return next();
            const items = findPages(OLD_ROOT)
                .filter((p) => p !== '/')
                .map((p) => `<li><a href="${p}">${p}</a></li>`)
                .join('');
            res.setHeader('Content-Type', 'text/html');
            res.end(`<!doctype html><title>Old lib</title><h1>Old lib pages</h1><ul>${items}</ul>`);
        });
    },
});

// Dev server for the archived pages under src/_oldLib/src (git-ignored).
//   pnpm dev:old  ->  http://localhost:5174/   (lists every page)
// The old code was written against its own `@` and `@lib` aliases, so they
// point at the old tree here, not at the current src.
export default defineConfig({
    root: OLD_ROOT,
    publicDir: r('./public'),
    cacheDir: r('./node_modules/.vite-old'),
    plugins: [landing()],
    resolve: {
        alias: [
            { find: /^@lib\//, replacement: OLD_ROOT + '/lib/' },
            { find: /^@\//, replacement: OLD_ROOT + '/' },
        ],
    },
    server: {
        port: 5174,
        strictPort: true,
        open: '/',
    },
});
