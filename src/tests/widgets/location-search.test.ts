// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocationSearch } from '@/widgets/locationSearch';
import type { GeoName } from '@/widgets/locationSearch';
import type { LibMap } from '@/components/mapping';
import { Typeahead } from '@/ui/combobox';
import type {
    TypeaheadSearchErrorDetail,
    TypeaheadSource,
    TypeaheadValueChangeDetail,
} from '@/ui/combobox';

const OTTAWA: GeoName = {
    name: 'Ottawa',
    latitude: 45.4215,
    longitude: -75.6972,
};

const GRABEN: GeoName = {
    name: 'Graben',
    latitude: 45.88,
    longitude: -77.18,
};

/** The source the next location search is given. None until a test says so. */
let found: TypeaheadSource<GeoName> | null = null;

/** Makes the next location search find `places`, and returns the source, to look at its calls. */
const searchFinds = (places: GeoName[] = []) => {
    const source = vi.fn<TypeaheadSource<GeoName>>(async () => places);
    found = source;
    return source;
};

beforeEach(() => {
    vi.useFakeTimers();
    found = null;
});

afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

describe('LocationSearch', () => {
    /** A location search in the page. */
    const create = (attrs: Record<string, string> = {}): LocationSearch => {
        const search = new LocationSearch();
        for (const [name, value] of Object.entries(attrs)) {
            search.setAttribute(name, value);
        }
        if (found) search.source = found;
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
            const search = create({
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
            const search = create({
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
            const search = create({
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
        const source = searchFinds([OTTAWA]);
        const search = create();

        type(search, 'Ot');
        await vi.advanceTimersByTimeAsync(1000);
        expect(source).not.toHaveBeenCalled();

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);
        expect(source).toHaveBeenCalledTimes(1);
        expect(source.mock.calls[0][0]).toBe('Ott');
    });

    it('waits for the user to stop typing, so a fast typist makes one request', async () => {
        const source = searchFinds([OTTAWA]);
        const search = create();

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(100);
        type(search, 'Otta');
        await vi.advanceTimersByTimeAsync(100);
        type(search, 'Ottaw');
        await vi.advanceTimersByTimeAsync(1000);

        expect(source).toHaveBeenCalledTimes(1);
        expect(source.mock.calls[0][0]).toBe('Ottaw');
    });

    it('lists the places by their name', async () => {
        searchFinds([OTTAWA, GRABEN]);
        const search = create();

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);

        expect(texts(search)).toEqual(['Ottawa', 'Graben']);
    });

    it('shows what the page says of each place, as any typeahead does', async () => {
        searchFinds([OTTAWA, GRABEN]);
        const search = create();
        search.itemLabel = (place) => `${place.name} (${place.latitude})`;

        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);

        expect(texts(search)).toEqual(['Ottawa (45.4215)', 'Graben (45.88)']);
    });

    it('tells the page the place the user picked, with its position', async () => {
        searchFinds([OTTAWA, GRABEN]);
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
        });
        expect(search.elems.input.value).toBe('Graben');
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

        it('moves the map to the place that the user picked', async () => {
            searchFinds([OTTAWA, GRABEN]);
            const search = create();
            const { map, zoomTo } = createMap();
            search.map = map;

            await pickGraben(search);

            expect(zoomTo).toHaveBeenCalledTimes(1);
            expect(zoomTo).toHaveBeenCalledWith(-77.18, 45.88);
        });

        it('clears the text once the map moves', async () => {
            searchFinds([OTTAWA, GRABEN]);
            const search = create();
            search.map = createMap().map;

            await pickGraben(search);

            expect(search.elems.input.value).toBe('');
        });

        it('still tells the page the place, so that it can close its panel', async () => {
            searchFinds([OTTAWA, GRABEN]);
            const search = create();
            search.map = createMap().map;
            const heard = vi.fn();
            search.addEventListener('valuechange', heard);

            await pickGraben(search);

            expect(heard).toHaveBeenCalledTimes(1);
        });

        it('moves the map it has now, and not the one it had', async () => {
            searchFinds([OTTAWA, GRABEN]);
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
            const search = create();
            const { map, zoomTo } = createMap();
            search.map = map;

            search.value = GRABEN;

            expect(zoomTo).not.toHaveBeenCalled();
        });

        describe('without a map', () => {
            it('does nothing with the place, leaves the text, and says so in development', async () => {
                searchFinds([OTTAWA, GRABEN]);
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const search = create();

                await pickGraben(search);

                expect(search.elems.input.value).toBe('Graben');
                expect(warn).toHaveBeenCalledTimes(1);
                expect(warn.mock.calls[0]?.[0]).toContain('"map"');
            });

            it('does not warn in production', async () => {
                searchFinds([OTTAWA, GRABEN]);
                vi.stubEnv('DEV', false);
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const search = create();

                await pickGraben(search);

                expect(warn).not.toHaveBeenCalled();
            });

            it('stops warning once it has a map', async () => {
                searchFinds([OTTAWA, GRABEN]);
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
        found = vi.fn(async (): Promise<GeoName[]> => {
            throw new Error('Request failed: 500');
        });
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
        found = (_text, signal) =>
            new Promise((_resolve, reject) => {
                signals.push(signal);
                signal.addEventListener('abort', () =>
                    reject(new DOMException('Aborted', 'AbortError'))
                );
            });
        const search = create();
        type(search, 'Ott');
        await vi.advanceTimersByTimeAsync(1000);

        type(search, 'Otta');
        await vi.advanceTimersByTimeAsync(1000);

        expect(signals).toHaveLength(2);
        expect(signals[0].aborted).toBe(true);
        expect(signals[1].aborted).toBe(false);
    });

    describe('source', () => {
        it('can be changed once it is on the page: the next search asks the new one', async () => {
            const first = searchFinds([OTTAWA]);
            const search = create();
            type(search, 'Ott');
            await vi.advanceTimersByTimeAsync(1000);

            const second = vi.fn<TypeaheadSource<GeoName>>(async () => [
                GRABEN,
            ]);
            search.source = second;
            type(search, 'Grab');
            await vi.advanceTimersByTimeAsync(1000);

            expect(first).toHaveBeenCalledTimes(1);
            expect(second).toHaveBeenCalledTimes(1);
            expect(texts(search)).toEqual(['Graben']);
        });

        describe('without one', () => {
            it('finds nothing, and says so in development', async () => {
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const search = create();

                type(search, 'Ott');
                await vi.advanceTimersByTimeAsync(1000);

                expect(texts(search)).toEqual([]);
                expect(warn).toHaveBeenCalledTimes(1);
                expect(warn.mock.calls[0]?.[0]).toContain('"source"');
            });

            it('does not warn in production', async () => {
                vi.stubEnv('DEV', false);
                const warn = vi
                    .spyOn(console, 'warn')
                    .mockImplementation(() => {});
                const search = create();

                type(search, 'Ott');
                await vi.advanceTimersByTimeAsync(1000);

                expect(warn).not.toHaveBeenCalled();
            });
        });
    });
});
