import { afterEach, describe, expect, it, vi } from 'vitest';
import rawConfig from '../../examples/app/config/config.json';
import {
    appConfig,
    loadConfig,
    localize,
} from '../../examples/app/config/config';
import type {
    RawAppConfig,
    RawLayerConfig,
} from '../../examples/app/config/config.types';

/** The file of every layer, as it is written: its texts in every language. */
const files = import.meta.glob<RawLayerConfig>(
    '../../examples/app/config/layers/*/*.json',
    { eager: true, import: 'default' }
);

const raw = rawConfig as RawAppConfig;

afterEach(() => {
    vi.restoreAllMocks();
});

describe('the config of the app', () => {
    describe('config.json', () => {
        it('has the groups and the layers, from the top', () => {
            expect(appConfig.groups.map((group) => group.id)).toEqual([
                'overlays',
                'base-maps',
            ]);
            expect(appConfig.layers.map((layer) => layer.id)).toEqual([
                'earthquakes',
                'fire-weather-stations',
                'air-temperature',
                'railways',
                'topographic',
                'satellite',
                'night-lights',
            ]);
        });

        it('has the layers of each group, in the order of the file', () => {
            const [overlays, baseMaps] = appConfig.groups;

            expect(overlays.layers.map((layer) => layer.id)).toEqual([
                'earthquakes',
                'fire-weather-stations',
                'air-temperature',
                'railways',
            ]);
            expect(baseMaps.layers.map((layer) => layer.id)).toEqual([
                'topographic',
                'satellite',
                'night-lights',
            ]);
        });

        it('lists all the layers, in the order of the groups', () => {
            expect(appConfig.layers).toEqual(
                appConfig.groups.flatMap((group) => group.layers)
            );
        });

        it('has no id twice among the groups and the layers: the toc names them by it', () => {
            const ids = [
                ...appConfig.groups.map((group) => group.id),
                ...appConfig.layers.map((layer) => layer.id),
            ];

            expect(new Set(ids).size).toBe(ids.length);
        });

        it('has each layer in a group that is listed', () => {
            const groups = raw.groups.map((group) => group.id);

            for (const { group } of raw.layers) {
                expect(groups).toContain(group);
            }
        });

        it('has at least five layers', () => {
            expect(appConfig.layers.length).toBeGreaterThanOrEqual(5);
        });
    });

    describe('the file of each layer of points', () => {
        const points = Object.values(files).flatMap((file) =>
            file.type === 'vector' ? [file] : []
        );

        it('is there: the app has layers of points to filter', () => {
            expect(points.length).toBeGreaterThanOrEqual(2);
        });

        it('has features from a GeoServer (WFS) or from GeoJSON', () => {
            for (const { id, source } of points) {
                expect(['wfs', 'geojson'], id).toContain(source.type);
                if (source.type === 'wfs') {
                    expect(source.typeName, id).toMatch(/\w+:\w+/);
                }
            }
        });

        it('has a number to draw and filter by, with a range and colours from one end to the other', () => {
            for (const { id, variable } of points) {
                expect(variable.id, id).toEqual(expect.any(String));
                expect(variable.unit, id).toEqual(expect.any(String));
                expect(variable.min, id).toBeLessThan(variable.max);
                expect(variable.colors.length, id).toBeGreaterThanOrEqual(2);
                expect(variable.step ?? 1, id).toBeGreaterThan(0);
            }
        });

        it('has a legend with the colours of the number, in the same order', () => {
            for (const { id, variable, legend } of points) {
                expect(
                    legend?.items?.map((item) => item.color),
                    id
                ).toEqual(variable.colors);
            }
        });
    });

    describe('the file of each layer', () => {
        it('is where config.json says, and has the id it says', () => {
            for (const { layerId, path } of raw.layers) {
                const file = files[`../../examples/app/config/layers/${path}`];

                expect(file, path).toBeDefined();
                expect(file.id).toBe(layerId);
            }
        });

        it('is in a folder that has its name', () => {
            for (const { layerId, path } of raw.layers) {
                expect(path).toBe(`${layerId}/${layerId}.json`);
            }
        });

        it('is listed in config.json: no layer is left out', () => {
            const listed = raw.layers.map(
                ({ path }) => `../../examples/app/config/layers/${path}`
            );

            expect(Object.keys(files).sort()).toEqual(listed.sort());
        });

        it('has its label in English and in French', () => {
            for (const file of Object.values(files)) {
                expect(file.label).toEqual({
                    en: expect.any(String),
                    fr: expect.any(String),
                });
            }
        });

        it('has a source with a secure url, and its attribution', () => {
            for (const { source } of Object.values(files)) {
                expect(source.url.startsWith('https://')).toBe(true);
                expect(source.attributions).toBeTruthy();
            }
        });

        it('has tiles of a server that is asked by zoom, column and row, or a WMS', () => {
            for (const file of Object.values(files)) {
                if (file.type !== 'tile') continue;

                const { id, source } = file;
                if (source.type === 'xyz') {
                    expect(source.url, id).toMatch(/\{z\}/);
                    expect(source.url, id).toMatch(/\{x\}/);
                    expect(source.url, id).toMatch(/\{y\}/);
                } else {
                    expect(source.params.LAYERS, id).toEqual(
                        expect.any(String)
                    );
                }
            }
        });

        it('is a layer of tiles or a layer of points', () => {
            for (const file of Object.values(files)) {
                expect(['tile', 'vector']).toContain(file.type);
            }
        });

        it('starts some layers on and some off, so that the toc shows both', () => {
            const visible = appConfig.layers.map(
                (layer) => layer.visible ?? true
            );

            expect(visible).toContain(true);
            expect(visible).toContain(false);
        });

        it('has the opacity of a layer between 0 and 1', () => {
            for (const { opacity } of appConfig.layers) {
                if (opacity === undefined) continue;
                expect(opacity).toBeGreaterThan(0);
                expect(opacity).toBeLessThanOrEqual(1);
            }
        });
    });

    describe('the texts', () => {
        it('are in one language in what the app uses', () => {
            for (const layer of appConfig.layers) {
                expect(typeof layer.label).toBe('string');
            }
            for (const group of appConfig.groups) {
                expect(typeof group.label).toBe('string');
            }
            expect(
                appConfig.layers.find(({ id }) => id === 'air-temperature')
                    ?.label
            ).toBe('Air temperature (forecast)');
            expect(appConfig.groups[1].label).toBe('Base maps');
        });

        it('are as they are when they are the same in every language', () => {
            expect(localize('Railways')).toBe('Railways');
        });

        it('are the one of the language that is asked for, English by default', () => {
            const text = { en: 'Railways', fr: 'Chemins de fer' };

            expect(localize(text)).toBe('Railways');
            expect(localize(text, 'fr')).toBe('Chemins de fer');
        });
    });

    describe('loadConfig', () => {
        const layer = (id: string): RawLayerConfig => ({
            type: 'tile',
            id,
            label: id.toUpperCase(),
            source: { type: 'xyz', url: `https://example.com/${id}` },
        });

        const config = (
            layers: RawAppConfig['layers'],
            groups: RawAppConfig['groups'] = [
                { id: 'g1', label: 'One' },
                { id: 'g2', label: { en: 'Two', fr: 'Deux' } },
            ]
        ): RawAppConfig => ({ groups, layers });

        it('puts each layer in its group, in the order of the file', () => {
            const loaded = loadConfig(
                config([
                    { layerId: 'a', path: 'a', group: 'g2' },
                    { layerId: 'b', path: 'b', group: 'g1' },
                    { layerId: 'c', path: 'c', group: 'g2' },
                ]),
                {
                    './layers/a': layer('a'),
                    './layers/b': layer('b'),
                    './layers/c': layer('c'),
                }
            );

            expect(loaded.groups.map((group) => group.id)).toEqual([
                'g1',
                'g2',
            ]);
            expect(loaded.groups[0].layers.map((each) => each.id)).toEqual([
                'b',
            ]);
            expect(loaded.groups[1].layers.map((each) => each.id)).toEqual([
                'a',
                'c',
            ]);
            expect(loaded.layers.map((each) => each.id)).toEqual([
                'b',
                'a',
                'c',
            ]);
        });

        it('has the labels of the groups and of the layers in one language', () => {
            const loaded = loadConfig(
                config([{ layerId: 'a', path: 'a', group: 'g2' }]),
                { './layers/a': layer('a') }
            );

            expect(loaded.groups[0].label).toBe('Two');
            expect(loaded.layers[0].label).toBe('A');
        });

        it('keeps the rest of what is in the file of a layer', () => {
            const file = {
                ...layer('a'),
                visible: false,
                opacity: 0.5,
            } satisfies RawLayerConfig;

            const loaded = loadConfig(
                config([{ layerId: 'a', path: 'a', group: 'g1' }]),
                { './layers/a': file }
            );

            expect(loaded.layers[0]).toMatchObject({
                type: 'tile',
                id: 'a',
                visible: false,
                opacity: 0.5,
                source: { type: 'xyz', url: 'https://example.com/a' },
            });
        });

        it('skips a layer whose file is not there, and says so', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const loaded = loadConfig(
                config([
                    { layerId: 'a', path: 'a', group: 'g1' },
                    { layerId: 'b', path: 'missing/b', group: 'g1' },
                ]),
                { './layers/a': layer('a') }
            );

            expect(loaded.layers.map((each) => each.id)).toEqual(['a']);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn.mock.calls[0][0]).toContain('missing/b');
        });

        it('skips a layer in a group that is not listed, and says so', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            const loaded = loadConfig(
                config([
                    { layerId: 'a', path: 'a', group: 'g1' },
                    { layerId: 'b', path: 'b', group: 'nowhere' },
                ]),
                { './layers/a': layer('a'), './layers/b': layer('b') }
            );

            expect(loaded.layers.map((each) => each.id)).toEqual(['a']);
            expect(warn.mock.calls[0][0]).toContain('nowhere');
        });

        it('leaves out a group that has no layers', () => {
            const loaded = loadConfig(
                config([{ layerId: 'a', path: 'a', group: 'g2' }]),
                { './layers/a': layer('a') }
            );

            expect(loaded.groups.map((group) => group.id)).toEqual(['g2']);
        });

        it('has nothing for no layers', () => {
            expect(loadConfig(config([]), {})).toEqual({
                groups: [],
                layers: [],
            });
        });
    });
});
