// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    createGeoNamesSource,
    formatGeoName,
    GEONAMES_EN,
    GEONAMES_FR,
    LocationSearch,
} from '@/widgets/locationSearch';
import type { GeoName, GeoNamesService } from '@/widgets/locationSearch';
import type { LibMap } from '@/components/mapping/map.types';
import { Typeahead } from '@/ui/typeahead';
import type {
    TypeaheadSearchErrorDetail,
    TypeaheadValueChangeDetail,
} from '@/ui/typeahead';

/** A place as the service answers with it, with the fields nobody reads. */
const apiItem = (fields: Record<string, unknown>) => ({
    id: 'ABCDE',
    links: { self: { href: 'https://example.test/ABCDE' } },
    category: 'O',
    ...fields,
});

const OTTAWA = apiItem({
    name: 'Ottawa',
    latitude: 45.4215,
    longitude: -75.6972,
    location: 'Ottawa; Eastern Ontario',
    province: { code: '35', links: {} },
});

const GRABEN = apiItem({
    name: 'Graben',
    latitude: 45.88,
    longitude: -77.18,
    location: null,
    province: { code: '24' },
});

/** What `fetch` answers with: only what the source reads of it. */
const answer = (body: unknown, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
});

/** Replaces `fetch` with a stub that answers `items`, and returns it. */
const stubFetch = (items: unknown[] = []) => {
    const stub = vi.fn(async (_url: string, _init?: RequestInit) =>
        answer({ items })
    );
    vi.stubGlobal('fetch', stub);
    return stub;
};

/** The URL `fetch` was last called with. */
const lastUrl = (stub: ReturnType<typeof stubFetch>): string =>
    stub.mock.calls.at(-1)![0];

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

describe('GeoNames source', () => {
    describe('the request', () => {
        it('asks the service for the names that start with the text', async () => {
            const fetch = stubFetch();

            await createGeoNamesSource()('Ottaw', new AbortController().signal);

            expect(fetch).toHaveBeenCalledTimes(1);
            expect(lastUrl(fetch)).toBe(
                'https://geogratis.gc.ca/services/geoname/en/geonames.json' +
                    '?q=Ottaw*&category=O&num=50&sort-field=name'
            );
        });

        it('encodes the text, as it can have spaces and symbols', async () => {
            const fetch = stubFetch();

            await createGeoNamesSource()(
                'Saint-Jean & Co',
                new AbortController().signal
            );

            expect(lastUrl(fetch)).toContain(
                'q=Saint-Jean%20%26%20Co*&category='
            );
        });

        it('gives fetch the signal of the search, so that it can be cancelled', async () => {
            const fetch = stubFetch();
            const controller = new AbortController();

            await createGeoNamesSource()('Ottaw', controller.signal);

            expect(fetch.mock.calls[0][1]?.signal).toBe(controller.signal);
        });

        it('asks the service it is given', async () => {
            const fetch = stubFetch();
            const service: GeoNamesService = {
                baseUrl: 'https://example.test/names.json',
                provinces: {},
                category: 'X',
                limit: 7,
                sortField: 'relevance',
            };

            await createGeoNamesSource(service)(
                'Lon',
                new AbortController().signal
            );

            expect(lastUrl(fetch)).toBe(
                'https://example.test/names.json' +
                    '?q=Lon*&category=X&num=7&sort-field=relevance'
            );
        });

        it('asks the English service unless it is told another', async () => {
            const fetch = stubFetch();
            const signal = new AbortController().signal;

            await createGeoNamesSource()('Qué', signal);
            expect(lastUrl(fetch)).toContain('/geoname/en/');

            await createGeoNamesSource(GEONAMES_FR)('Qué', signal);
            expect(lastUrl(fetch)).toContain('/geoname/fr/');
        });
    });

    describe('the places', () => {
        it('are what the page works with: the name, the position, the location and the province', async () => {
            stubFetch([OTTAWA]);

            const places = await createGeoNamesSource()(
                'Ott',
                new AbortController().signal
            );

            expect(places).toEqual<GeoName[]>([
                {
                    name: 'Ottawa',
                    latitude: 45.4215,
                    longitude: -75.6972,
                    location: 'Ottawa; Eastern Ontario',
                    province: 'Ontario',
                },
            ]);
        });

        it('have no location when the service has none (it says null)', async () => {
            stubFetch([GRABEN]);

            const [place] = await createGeoNamesSource()(
                'Gra',
                new AbortController().signal
            );

            expect(place.location).toBeUndefined();
            expect(place.province).toBe('Quebec');
        });

        it('have no province when the service gives no code', async () => {
            stubFetch([
                apiItem({ name: 'Nowhere', latitude: 1, longitude: 2 }),
            ]);

            const [place] = await createGeoNamesSource()(
                'Now',
                new AbortController().signal
            );

            expect(place.province).toBeUndefined();
        });

        it('have the code as province when it is not one that is known', async () => {
            stubFetch([
                apiItem({
                    name: 'Elsewhere',
                    latitude: 1,
                    longitude: 2,
                    province: { code: '99' },
                }),
            ]);

            const [place] = await createGeoNamesSource()(
                'Els',
                new AbortController().signal
            );

            expect(place.province).toBe('99');
        });

        it('have the province named by the service that is asked', async () => {
            stubFetch([GRABEN]);

            const [place] = await createGeoNamesSource(GEONAMES_FR)(
                'Gra',
                new AbortController().signal
            );

            expect(place.province).toBe('Québec');
        });

        it('are as many as the service answers with, in its order', async () => {
            stubFetch([OTTAWA, GRABEN]);

            const places = await createGeoNamesSource()(
                'Ott',
                new AbortController().signal
            );

            expect(places.map((place) => place.name)).toEqual([
                'Ottawa',
                'Graben',
            ]);
        });

        it('are none when the answer has no items', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn(async () => answer({}))
            );

            const places = await createGeoNamesSource()(
                'Zzz',
                new AbortController().signal
            );

            expect(places).toEqual([]);
        });
    });

    describe('a search that fails', () => {
        it('rejects when the service answers with an error', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn(async () => answer({}, 503))
            );

            await expect(
                createGeoNamesSource()('Ott', new AbortController().signal)
            ).rejects.toThrow('Request failed: 503');
        });

        it('rejects when the request fails', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn(async () => {
                    throw new TypeError('Failed to fetch');
                })
            );

            await expect(
                createGeoNamesSource()('Ott', new AbortController().signal)
            ).rejects.toThrow('Failed to fetch');
        });

        it('rejects when the search is cancelled and fetch fails because of it', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn(
                    (_url: string, init?: RequestInit) =>
                        new Promise((_resolve, reject) => {
                            init?.signal?.addEventListener('abort', () =>
                                reject(
                                    new DOMException('Aborted', 'AbortError')
                                )
                            );
                        })
                )
            );
            const controller = new AbortController();

            const search = createGeoNamesSource()('Ott', controller.signal);
            controller.abort();

            await expect(search).rejects.toThrow('Aborted');
        });
    });
});

describe('formatGeoName', () => {
    const place: GeoName = { name: 'Ottawa', latitude: 1, longitude: 2 };

    it('is the name when there is nothing else', () => {
        expect(formatGeoName(place)).toBe('Ottawa');
    });

    it('adds where it is', () => {
        expect(formatGeoName({ ...place, location: 'Eastern Ontario' })).toBe(
            'Ottawa - Eastern Ontario'
        );
    });

    it('adds the province', () => {
        expect(formatGeoName({ ...place, province: 'Ontario' })).toBe(
            'Ottawa (Ontario)'
        );
    });

    it('adds both, the location first', () => {
        expect(
            formatGeoName({
                ...place,
                location: 'Eastern Ontario',
                province: 'Ontario',
            })
        ).toBe('Ottawa - Eastern Ontario (Ontario)');
    });
});

describe('the services', () => {
    it('name the same provinces in both languages', () => {
        expect(Object.keys(GEONAMES_FR.provinces)).toEqual(
            Object.keys(GEONAMES_EN.provinces)
        );
    });

    it('ask for the same names and differ in the language', () => {
        expect({ ...GEONAMES_FR, baseUrl: '', provinces: {} }).toEqual({
            ...GEONAMES_EN,
            baseUrl: '',
            provinces: {},
        });
        expect(GEONAMES_EN.baseUrl).toContain('/en/');
        expect(GEONAMES_FR.baseUrl).toContain('/fr/');
    });
});

describe('LocationSearch', () => {
    /** A location search in the page. */
    const create = (
        service?: GeoNamesService,
        attrs: Record<string, string> = {}
    ): LocationSearch => {
        const search = new LocationSearch();
        for (const [name, value] of Object.entries(attrs)) {
            search.setAttribute(name, value);
        }
        if (service) search.service = service;
        return document.body.appendChild(search);
    };

    /** The user types `text` in the field. */
    const type = (search: LocationSearch, text: string): void => {
        const { input } = search.elems;
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    /** What the list shows. */
    const texts = (search: LocationSearch): string[] =>
        Array.from(search.querySelectorAll('[role=option]')).map(
            (option) => option.textContent ?? ''
        );

    describe('what it is', () => {
        it('is a typeahead of places, registered under its own tag', () => {
            const search = create();

            expect(search).toBeInstanceOf(Typeahead);
            expect(search.localName).toBe('location-search-component');
            expect(search.classList.contains('typeahead-component')).toBe(true);
        });

        it('can be written in HTML, with the attributes of a typeahead', () => {
            document.body.innerHTML =
                '<location-search-component placeholder="Where?" min-length="2"></location-search-component>';
            const search = document.body.firstElementChild as LocationSearch;

            expect(search).toBeInstanceOf(LocationSearch);
            expect(search.elems.input.placeholder).toBe('Where?');
            expect(search.minLength).toBe(2);
            expect(search.label).toBe('Location search box');
        });
    });

    describe('its own defaults', () => {
        it('has texts of its own, as properties the page can set', () => {
            const search = create();

            expect(search.label).toBe('Location search box');
            expect(search.placeholder).toBe('Enter the name of a place…');
            expect(search.errorText).toBe('Search is currently unavailable.');
            expect(search.elems.input.placeholder).toBe(
                'Enter the name of a place…'
            );
            expect(search.elems.input.getAttribute('aria-label')).toBe(
                'Location search box'
            );

            search.placeholder = 'Entrez le nom d’un lieu…';
            expect(search.elems.input.placeholder).toBe(
                'Entrez le nom d’un lieu…'
            );
        });

        it('has a minimum of 3 letters', () => {
            expect(create().minLength).toBe(3);
        });

        it('writes no attribute for its defaults', () => {
            const search = create();

            for (const name of [
                'min-length',
                'label',
                'placeholder',
                'error-text',
            ]) {
                expect(search.hasAttribute(name)).toBe(false);
            }
        });

        it('keeps what the page sets', () => {
            const search = create(undefined, {
                'min-length': '5',
                label: 'Chercher',
                placeholder: 'Où ?',
                'error-text': 'Indisponible',
            });

            expect(search.minLength).toBe(5);
            expect(search.label).toBe('Chercher');
            expect(search.placeholder).toBe('Où ?');
            expect(search.errorText).toBe('Indisponible');
        });

        it('keeps a text the page sets empty: it can do without a placeholder', () => {
            const search = create(undefined, {
                placeholder: '',
                label: '',
                'error-text': '',
            });

            expect(search.placeholder).toBe('');
            expect(search.elems.input.placeholder).toBe('');
            expect(search.label).toBe('');
            expect(search.elems.input.hasAttribute('aria-label')).toBe(false);
            expect(search.errorText).toBe('');
        });

        it('goes back to its defaults when the page takes its own away', () => {
            const search = create(undefined, {
                'min-length': '5',
                placeholder: 'Où ?',
            });

            search.removeAttribute('min-length');
            search.removeAttribute('placeholder');

            expect(search.minLength).toBe(3);
            expect(search.placeholder).toBe('Enter the name of a place…');
            expect(search.elems.input.placeholder).toBe(
                'Enter the name of a place…'
            );
        });

        it('can set them as properties', () => {
            const search = create();

            search.minLength = 1;
            search.label = 'Chercher';
            search.errorText = 'Indisponible';

            expect(search.getAttribute('min-length')).toBe('1');
            expect(search.minLength).toBe(1);
            expect(search.label).toBe('Chercher');
            expect(search.errorText).toBe('Indisponible');
            expect(search.elems.input.getAttribute('aria-label')).toBe(
                'Chercher'
            );
        });
    });

    it('does not search until the text has 3 letters', async () => {
        const fetch = stubFetch([OTTAWA]);
        const search = create();

        type(search, 'Ot');
        await vi.advanceTimersByTimeAsync(1000);
        expect(fetch).not.toHaveBeenCalled();

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(lastUrl(fetch)).toContain('q=Ott*');
    });

    it('waits for the user to stop typing, so a fast typist makes one request', async () => {
        const fetch = stubFetch([OTTAWA]);
        const search = create();

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(100);
        type(search, 'Otta');
        await vi.advanceTimersByTimeAsync(100);
        type(search, 'Ottaw');
        await vi.advanceTimersByTimeAsync(1000);

        expect(fetch).toHaveBeenCalledTimes(1);
        expect(lastUrl(fetch)).toContain('q=Ottaw*');
    });

    it('lists the places with their location and province', async () => {
        stubFetch([OTTAWA, GRABEN]);
        const search = create();

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);

        expect(texts(search)).toEqual([
            'Ottawa - Ottawa; Eastern Ontario (Ontario)',
            'Graben (Quebec)',
        ]);
    });

    it('tells the page the place the user picked, with its position', async () => {
        stubFetch([OTTAWA, GRABEN]);
        // It has no map here: it warns, which this test is not about.
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const search = create();
        const heard =
            vi.fn<(detail: TypeaheadValueChangeDetail<GeoName>) => void>();
        search.addEventListener('valuechange', (event) =>
            heard(
                (event as CustomEvent<TypeaheadValueChangeDetail<GeoName>>)
                    .detail
            )
        );
        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);

        search.querySelectorAll<HTMLElement>('[role=option]')[1].click();

        expect(heard).toHaveBeenCalledTimes(1);
        expect(heard.mock.calls[0][0].value).toEqual({
            name: 'Graben',
            latitude: 45.88,
            longitude: -77.18,
            location: undefined,
            province: 'Quebec',
        });
        expect(search.elems.input.value).toBe('Graben (Quebec)');
    });

    describe('the map', () => {
        /** A map that only says where it is told to go. */
        const createMap = () => {
            const zoomTo = vi.fn();
            return { map: { zoomTo } as unknown as LibMap, zoomTo };
        };

        /** The user searches and picks the second place, Graben. */
        const pickGraben = async (search: LocationSearch): Promise<void> => {
            type(search, 'Ott');
            await vi.advanceTimersByTimeAsync(1000);
            search.querySelectorAll<HTMLElement>('[role=option]')[1].click();
        };

        it('has no map until the page gives it one', () => {
            stubFetch();

            expect(create().map).toBeNull();
        });

        it('moves the map to the place that the user picked', async () => {
            stubFetch([OTTAWA, GRABEN]);
            const search = create();
            const { map, zoomTo } = createMap();
            search.map = map;

            await pickGraben(search);

            expect(zoomTo).toHaveBeenCalledTimes(1);
            expect(zoomTo).toHaveBeenCalledWith(-77.18, 45.88);
        });

        it('clears the text once the map moves', async () => {
            stubFetch([OTTAWA, GRABEN]);
            const search = create();
            search.map = createMap().map;

            await pickGraben(search);

            expect(search.elems.input.value).toBe('');
        });

        it('still tells the page the place, so that it can close its panel', async () => {
            stubFetch([OTTAWA, GRABEN]);
            const search = create();
            search.map = createMap().map;
            const heard = vi.fn();
            search.addEventListener('valuechange', heard);

            await pickGraben(search);

            expect(heard).toHaveBeenCalledTimes(1);
        });

        it('moves the map it has now, and not the one it had', async () => {
            stubFetch([OTTAWA, GRABEN]);
            const search = create();
            const before = createMap();
            const now = createMap();
            search.map = before.map;
            search.map = now.map;

            await pickGraben(search);

            expect(before.zoomTo).not.toHaveBeenCalled();
            expect(now.zoomTo).toHaveBeenCalledTimes(1);
        });

        it('does not move the map when the page sets the value: only what the user picks does', () => {
            stubFetch();
            const search = create();
            const { map, zoomTo } = createMap();
            search.map = map;

            search.value = {
                name: 'Graben',
                latitude: 45.88,
                longitude: -77.18,
                location: undefined,
                province: 'Quebec',
            };

            expect(zoomTo).not.toHaveBeenCalled();
        });

        describe('without a map', () => {
            it('does nothing with the place, leaves the text, and says so in development', async () => {
                stubFetch([OTTAWA, GRABEN]);
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const search = create();

                await pickGraben(search);

                expect(search.elems.input.value).toBe('Graben (Quebec)');
                expect(warn).toHaveBeenCalledTimes(1);
                expect(warn.mock.calls[0]?.[0]).toContain('"map"');
            });

            it('does not warn in production', async () => {
                stubFetch([OTTAWA, GRABEN]);
                vi.stubEnv('DEV', false);
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const search = create();

                await pickGraben(search);

                expect(warn).not.toHaveBeenCalled();
            });

            it('stops warning once it has a map', async () => {
                stubFetch([OTTAWA, GRABEN]);
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const search = create();
                search.map = createMap().map;

                await pickGraben(search);

                expect(warn).not.toHaveBeenCalled();
            });
        });
    });

    it('says the search is unavailable when the service fails, and tells the page', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => answer({}, 500))
        );
        const search = create();
        const failed = vi.fn<(detail: TypeaheadSearchErrorDetail) => void>();
        search.addEventListener('searcherror', (event) =>
            failed((event as CustomEvent<TypeaheadSearchErrorDetail>).detail)
        );

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);

        expect(search.querySelectorAll('[role=option]')).toHaveLength(0);
        expect(
            search.querySelector<HTMLElement>('.dropdown__message')!.textContent
        ).toBe('Search is currently unavailable.');
        expect(failed).toHaveBeenCalledTimes(1);
        expect(failed.mock.calls[0][0].query).toBe('Ott');
    });

    it('cancels the request of a text that is no longer there', async () => {
        const signals: AbortSignal[] = [];
        vi.stubGlobal(
            'fetch',
            vi.fn(
                (_url: string, init?: RequestInit) =>
                    new Promise((_resolve, reject) => {
                        signals.push(init!.signal!);
                        init?.signal?.addEventListener('abort', () =>
                            reject(new DOMException('Aborted', 'AbortError'))
                        );
                    })
            )
        );
        const search = create();
        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);

        type(search, 'Otta');
        await vi.advanceTimersByTimeAsync(1000);

        expect(signals).toHaveLength(2);
        expect(signals[0].aborted).toBe(true);
        expect(signals[1].aborted).toBe(false);
    });

    describe('service', () => {
        it('is the English one unless the page says another', () => {
            expect(create().service).toBe(GEONAMES_EN);
        });

        it('asks the service it is given', async () => {
            const fetch = stubFetch([GRABEN]);
            const search = create(GEONAMES_FR);

            type(search, 'Gra');
            await vi.advanceTimersByTimeAsync(1000);

            expect(search.service).toBe(GEONAMES_FR);
            expect(lastUrl(fetch)).toContain('/geoname/fr/');
            expect(texts(search)).toEqual(['Graben (Québec)']);
        });

        it('asks the English one when it is not given another', async () => {
            const fetch = stubFetch([GRABEN]);
            const search = create();

            type(search, 'Gra');
            await vi.advanceTimersByTimeAsync(1000);

            expect(lastUrl(fetch)).toContain('/geoname/en/');
            expect(texts(search)).toEqual(['Graben (Quebec)']);
        });

        it('can be changed once it is on the page: the next search asks the new one', async () => {
            const fetch = stubFetch([GRABEN]);
            const search = create();
            type(search, 'Gra');
            await vi.advanceTimersByTimeAsync(1000);

            search.service = GEONAMES_FR;
            type(search, 'Grab');
            await vi.advanceTimersByTimeAsync(1000);

            expect(lastUrl(fetch)).toContain('/geoname/fr/');
            expect(texts(search)).toEqual(['Graben (Québec)']);
        });
    });
});
