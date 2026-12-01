// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dropdown } from '@/ui/dropdown';
import { Typeahead } from '@/ui/typeahead/typeahead';
import type {
    TypeaheadSearchErrorDetail,
    TypeaheadSource,
    TypeaheadValueChangeDetail,
} from '@/ui/typeahead';

const PLACES = ['Paris', 'Parma', 'Parkland', 'London'];

/** A source over a list the page has: an `async` function that filters it. */
const filtering =
    (items: string[]): TypeaheadSource<string> =>
    async (query) =>
        items.filter((item) =>
            item.toLowerCase().startsWith(query.toLowerCase())
        );

/** A promise the test settles when it wants. */
const deferred = <V>() => {
    let resolve!: (value: V) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<V>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
};

/**
 * A typeahead in the page. It searches at once (no `debounce`) unless the test
 * says otherwise, to keep the time out of the tests that are not about it.
 */
const create = (
    source: TypeaheadSource<string> = filtering(PLACES),
    attrs: Record<string, string> = {}
): Typeahead<string> => {
    const element = new Typeahead<string>();
    element.setAttribute('debounce', '0');
    for (const [name, value] of Object.entries(attrs)) {
        element.setAttribute(name, value);
    }
    element.source = source;
    return document.body.appendChild(element);
};

/** The dropdown inside the typeahead. */
const dropdownOf = (typeahead: Typeahead<string>): Dropdown<string> =>
    typeahead.querySelector('dropdown-component') as Dropdown<string>;

/** The options of the list. */
const options = (typeahead: Typeahead<string>): HTMLElement[] =>
    Array.from(typeahead.querySelectorAll<HTMLElement>('[role=option]'));

/** The text of the options, which is what the user reads. */
const texts = (typeahead: Typeahead<string>): string[] =>
    options(typeahead).map((option) => option.textContent ?? '');

/** What the list says in place of the items, empty if it says nothing. */
const messageOf = (typeahead: Typeahead<string>): string => {
    const message = typeahead.querySelector<HTMLElement>('.dropdown__message')!;
    return message.hidden ? '' : (message.textContent ?? '');
};

/** What a screen reader is told through the status region. */
const statusOf = (typeahead: Typeahead<string>): string =>
    typeahead.elems.status.textContent ?? '';

/** Whether the list (or its message) is on the screen. */
const isOpen = (typeahead: Typeahead<string>): boolean =>
    dropdownOf(typeahead).classList.contains('is-shown');

/** The user types `text` in the field. */
const type = (typeahead: Typeahead<string>, text: string): void => {
    const { input } = typeahead.elems;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
};

/** Presses a key in the field and returns the event, to see what became of it. */
const press = (typeahead: Typeahead<string>, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
    });
    typeahead.elems.input.dispatchEvent(event);
    return event;
};

/** Lets the promises, and `ms` of time, go by. */
const settle = async (ms = 0): Promise<void> => {
    await vi.advanceTimersByTimeAsync(ms);
};

/** Listens to `valuechange` and returns what it hears. */
const listen = (
    typeahead: Typeahead<string>
): ReturnType<
    typeof vi.fn<(detail: TypeaheadValueChangeDetail<string>) => void>
> => {
    const heard = vi.fn<(detail: TypeaheadValueChangeDetail<string>) => void>();
    typeahead.addEventListener('valuechange', (event) =>
        heard((event as CustomEvent<TypeaheadValueChangeDetail<string>>).detail)
    );
    return heard;
};

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
    Reflect.deleteProperty(document.documentElement, 'clientHeight');
});

describe('Typeahead', () => {
    describe('render', () => {
        it('renders a text field that can be typed in, as a combobox for a list', () => {
            const typeahead = create();
            const { input } = typeahead.elems;

            expect(typeahead.classList.contains('typeahead-component')).toBe(
                true
            );
            expect(input.type).toBe('text');
            expect(input.readOnly).toBe(false);
            expect(input.getAttribute('role')).toBe('combobox');
            expect(input.getAttribute('aria-autocomplete')).toBe('list');
            expect(input.getAttribute('aria-haspopup')).toBe('listbox');
            expect(input.getAttribute('aria-expanded')).toBe('false');
            expect(input.getAttribute('aria-controls')).toBe(
                dropdownOf(typeahead).listId
            );
        });

        it('has the dropdown inside, under the field', () => {
            const typeahead = create();

            expect(dropdownOf(typeahead).anchor).toBe(typeahead.elems.field);
            expect(typeahead.elems.field.contains(dropdownOf(typeahead))).toBe(
                true
            );
        });

        it('has a status region for screen readers', () => {
            const typeahead = create();

            expect(typeahead.elems.status.getAttribute('role')).toBe('status');
            expect(statusOf(typeahead)).toBe('');
        });

        it('shows the placeholder and names the field and the list with the label', () => {
            const typeahead = create(undefined, {
                placeholder: 'Search a place',
                label: 'Place',
            });

            expect(typeahead.elems.input.placeholder).toBe('Search a place');
            expect(typeahead.elems.input.getAttribute('aria-label')).toBe(
                'Place'
            );
            expect(dropdownOf(typeahead).label).toBe('Place');
        });

        it('follows its attributes after it is rendered', () => {
            const typeahead = create();

            typeahead.placeholder = 'Where?';
            typeahead.label = 'Place';
            expect(typeahead.elems.input.placeholder).toBe('Where?');
            expect(typeahead.elems.input.getAttribute('aria-label')).toBe(
                'Place'
            );

            typeahead.removeAttribute('label');
            expect(typeahead.elems.input.hasAttribute('aria-label')).toBe(
                false
            );
        });

        it('has defaults for the numbers and the texts', () => {
            const typeahead = new Typeahead<string>();

            expect(typeahead.debounce).toBe(300);
            expect(typeahead.minLength).toBe(1);
            expect(typeahead.emptyText).toBe('No matches');
            expect(typeahead.loadingText).toBe('Searching…');
            expect(typeahead.errorText).toBe('The search failed');
        });

        it('takes the numbers and the texts from its attributes or its properties', () => {
            const typeahead = new Typeahead<string>();
            typeahead.setAttribute('debounce', '120');
            typeahead.minLength = 3;
            typeahead.emptyText = 'Nada';
            typeahead.loadingText = 'Buscando…';
            typeahead.errorText = 'Falló';

            expect(typeahead.getAttribute('min-length')).toBe('3');
            expect(typeahead.debounce).toBe(120);
            expect(typeahead.minLength).toBe(3);
            expect(typeahead.getAttribute('empty-text')).toBe('Nada');
            expect(typeahead.getAttribute('loading-text')).toBe('Buscando…');
            expect(typeahead.getAttribute('error-text')).toBe('Falló');
        });

        it('falls back to the default when a number is not one', () => {
            const typeahead = new Typeahead<string>();

            typeahead.setAttribute('debounce', 'soon');
            typeahead.setAttribute('min-length', '-2');
            expect(typeahead.debounce).toBe(300);
            expect(typeahead.minLength).toBe(1);

            typeahead.setAttribute('debounce', '');
            expect(typeahead.debounce).toBe(300);
        });

        it('can be set before it is in the page', () => {
            const typeahead = new Typeahead<string>();
            typeahead.placeholder = 'Search';
            typeahead.value = 'Paris';

            document.body.append(typeahead);

            expect(typeahead.elems.input.placeholder).toBe('Search');
            expect(typeahead.elems.input.value).toBe('Paris');
        });
    });

    describe('searching', () => {
        it('asks the source for what was typed, once the user stops typing', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source, { debounce: '300' });

            type(typeahead, 'Par');
            await settle(299);
            expect(source).not.toHaveBeenCalled();

            await settle(1);
            expect(source).toHaveBeenCalledTimes(1);
            expect(source).toHaveBeenCalledWith('Par', expect.any(AbortSignal));
        });

        it('waits for 300 milliseconds when it is not told how long', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);
            typeahead.removeAttribute('debounce');

            type(typeahead, 'Par');
            await settle(299);
            expect(source).not.toHaveBeenCalled();

            await settle(1);
            expect(source).toHaveBeenCalledTimes(1);
        });

        it('asks at once with no debounce', () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);

            type(typeahead, 'Par');

            expect(source).toHaveBeenCalledTimes(1);
        });

        it('asks only for the last thing typed', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source, { debounce: '300' });

            type(typeahead, 'P');
            await settle(200);
            type(typeahead, 'Pa');
            await settle(200);
            type(typeahead, 'Par');
            await settle(300);

            expect(source).toHaveBeenCalledTimes(1);
            expect(source).toHaveBeenCalledWith('Par', expect.any(AbortSignal));
        });

        it('passes the text as it was typed', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);

            type(typeahead, ' Par ');
            await settle();

            expect(source).toHaveBeenCalledWith(
                ' Par ',
                expect.any(AbortSignal)
            );
        });

        it('shows what the source found, in a list that is open', async () => {
            const typeahead = create();

            type(typeahead, 'Par');
            await settle();

            expect(texts(typeahead)).toEqual(['Paris', 'Parma', 'Parkland']);
            expect(isOpen(typeahead)).toBe(true);
            expect(messageOf(typeahead)).toBe('');
            expect(typeahead.elems.input.getAttribute('aria-expanded')).toBe(
                'true'
            );
        });

        it('works with data the page has, with no waiting for a request', async () => {
            const typeahead = create(async () => PLACES);

            type(typeahead, 'x');
            await settle();

            expect(texts(typeahead)).toEqual(PLACES);
        });

        it('draws every item with the label, or with renderItem', async () => {
            const typeahead = create();
            type(typeahead, 'Lon');
            await settle();
            expect(texts(typeahead)).toEqual(['London']);

            typeahead.renderItem = (place) => `» ${place}`;
            expect(texts(typeahead)).toEqual(['» London']);

            typeahead.renderItem = null;
            typeahead.itemLabel = (place) => place.toUpperCase();
            expect(texts(typeahead)).toEqual(['LONDON']);
        });

        it('does not search for text shorter than the minimum length, and closes the list', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source, { 'min-length': '3' });

            type(typeahead, 'Pa');
            await settle();
            expect(source).not.toHaveBeenCalled();
            expect(isOpen(typeahead)).toBe(false);

            type(typeahead, 'Par');
            await settle();
            expect(isOpen(typeahead)).toBe(true);

            type(typeahead, 'Pa');
            await settle();
            expect(isOpen(typeahead)).toBe(false);
            expect(texts(typeahead)).toEqual([]);
        });

        it('does not search for an empty field with the default minimum length', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);

            type(typeahead, '');
            await settle();

            expect(source).not.toHaveBeenCalled();
            expect(isOpen(typeahead)).toBe(false);
        });

        it('is not made inert when it is disabled: its field is, and still announced', () => {
            const typeahead = create(vi.fn(), { disabled: '' });

            expect(typeahead.elems.input.disabled).toBe(true);
            expect(typeahead.hasAttribute('inert')).toBe(false);
        });

        it('does not search while disabled', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source, { disabled: '' });

            expect(typeahead.elems.input.disabled).toBe(true);
            type(typeahead, 'Par');
            await settle();

            expect(source).not.toHaveBeenCalled();
        });

        it('closes the list and drops the search when it is disabled', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();
            expect(isOpen(typeahead)).toBe(true);

            typeahead.disabled = true;

            expect(isOpen(typeahead)).toBe(false);
        });
    });

    describe('states', () => {
        it('says it is searching while it waits, with no items', async () => {
            const answer = deferred<string[]>();
            const typeahead = create(() => answer.promise);

            type(typeahead, 'Par');

            expect(messageOf(typeahead)).toBe('Searching…');
            expect(options(typeahead)).toEqual([]);
            expect(isOpen(typeahead)).toBe(true);
            expect(typeahead.elems.input.getAttribute('aria-expanded')).toBe(
                'false'
            );

            answer.resolve(['Paris']);
            await settle();
            expect(messageOf(typeahead)).toBe('');
            expect(texts(typeahead)).toEqual(['Paris']);
        });

        it('says it is searching while it waits for the debounce too', () => {
            const typeahead = create(filtering(PLACES), { debounce: '300' });

            type(typeahead, 'Par');

            expect(messageOf(typeahead)).toBe('Searching…');
        });

        it('does not keep the suggestions of the last text while it searches for the next', async () => {
            const answer = deferred<string[]>();
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();
            expect(texts(typeahead)).toHaveLength(3);

            typeahead.source = () => answer.promise;
            type(typeahead, 'Pari');

            expect(texts(typeahead)).toEqual([]);
            // Enter cannot pick a suggestion for the text that is gone.
            const heard = listen(typeahead);
            press(typeahead, 'Enter');
            expect(heard).not.toHaveBeenCalled();
        });

        it('does not tell a screen reader at every key that it is searching', () => {
            const answer = deferred<string[]>();
            const typeahead = create(() => answer.promise);

            type(typeahead, 'Par');

            expect(statusOf(typeahead)).toBe('');
        });

        it('says there are no matches when the source found nothing, to everybody', async () => {
            const typeahead = create();

            type(typeahead, 'zzz');
            await settle();

            expect(messageOf(typeahead)).toBe('No matches');
            expect(statusOf(typeahead)).toBe('No matches');
            expect(options(typeahead)).toEqual([]);
            expect(isOpen(typeahead)).toBe(true);
            expect(typeahead.elems.input.getAttribute('aria-expanded')).toBe(
                'false'
            );
            expect(typeahead.classList.contains('is-failed')).toBe(false);
        });

        it('says the search failed when the source failed, apart from no matches', async () => {
            const typeahead = create(async () => {
                throw new Error('offline');
            });

            type(typeahead, 'Par');
            await settle();

            expect(messageOf(typeahead)).toBe('The search failed');
            expect(statusOf(typeahead)).toBe('The search failed');
            expect(options(typeahead)).toEqual([]);
            expect(typeahead.classList.contains('is-failed')).toBe(true);
        });

        it('also fails when the source throws before it returns a promise', async () => {
            const typeahead = create(() => {
                throw new Error('bug');
            });

            type(typeahead, 'Par');
            await settle();

            expect(messageOf(typeahead)).toBe('The search failed');
        });

        it('dispatches searcherror with the text and the cause', async () => {
            const cause = new Error('offline');
            const typeahead = create(async () => {
                throw cause;
            });
            const heard = vi.fn<(detail: TypeaheadSearchErrorDetail) => void>();
            document.addEventListener('searcherror', (event) =>
                heard((event as CustomEvent<TypeaheadSearchErrorDetail>).detail)
            );

            type(typeahead, 'Par');
            await settle();

            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ query: 'Par', error: cause });
        });

        it('is no longer failed after the next search that works', async () => {
            const typeahead = create(async () => {
                throw new Error('offline');
            });
            type(typeahead, 'Par');
            await settle();
            expect(typeahead.classList.contains('is-failed')).toBe(true);

            typeahead.source = filtering(PLACES);
            type(typeahead, 'Pari');
            await settle();

            expect(typeahead.classList.contains('is-failed')).toBe(false);
            expect(texts(typeahead)).toEqual(['Paris']);
            expect(statusOf(typeahead)).toBe('');
        });

        it('says the texts the page set', async () => {
            const answer = deferred<string[]>();
            const typeahead = create(() => answer.promise, {
                'loading-text': 'Buscando…',
                'empty-text': 'Nada',
                'error-text': 'Falló',
            });

            type(typeahead, 'Par');
            expect(messageOf(typeahead)).toBe('Buscando…');

            answer.resolve([]);
            await settle();
            expect(messageOf(typeahead)).toBe('Nada');

            typeahead.source = async () => {
                throw new Error('x');
            };
            type(typeahead, 'Pari');
            await settle();
            expect(messageOf(typeahead)).toBe('Falló');
        });

        it('says a text that changes while it is on the screen', async () => {
            const typeahead = create();
            type(typeahead, 'zzz');
            await settle();

            typeahead.emptyText = 'Nothing here';

            expect(messageOf(typeahead)).toBe('Nothing here');
            expect(statusOf(typeahead)).toBe('Nothing here');
        });

        it('does not draw the messages as items, nor lets them be picked', async () => {
            const render = vi.fn((place: string) => place);
            const typeahead = create();
            typeahead.renderItem = render;
            const heard = listen(typeahead);

            type(typeahead, 'zzz');
            await settle();
            const message =
                typeahead.querySelector<HTMLElement>('.dropdown__message')!;
            message.click();
            press(typeahead, 'ArrowDown');
            press(typeahead, 'Enter');

            expect(render).not.toHaveBeenCalled();
            expect(heard).not.toHaveBeenCalled();
            expect(typeahead.elems.input.value).toBe('zzz');
        });
    });

    describe('answers that arrive late', () => {
        it('does not let a slow answer replace a newer one', async () => {
            const slow = deferred<string[]>();
            const fast = deferred<string[]>();
            const answers = [slow, fast];
            const typeahead = create(() => answers.shift()!.promise);

            type(typeahead, 'Par');
            type(typeahead, 'Pari');
            fast.resolve(['Paris']);
            await settle();
            expect(texts(typeahead)).toEqual(['Paris']);

            slow.resolve(['Parma', 'Parkland']);
            await settle();

            expect(texts(typeahead)).toEqual(['Paris']);
        });

        it('does not let a slow failure replace a newer answer', async () => {
            const slow = deferred<string[]>();
            const fast = deferred<string[]>();
            const answers = [slow, fast];
            const typeahead = create(() => answers.shift()!.promise);

            type(typeahead, 'Par');
            type(typeahead, 'Pari');
            fast.resolve(['Paris']);
            await settle();
            slow.reject(new Error('late'));
            await settle();

            expect(texts(typeahead)).toEqual(['Paris']);
            expect(typeahead.classList.contains('is-failed')).toBe(false);
        });

        it('drops an answer that arrives after the user left the field', async () => {
            const answer = deferred<string[]>();
            const typeahead = create(() => answer.promise);
            typeahead.focus();
            type(typeahead, 'Par');

            typeahead.elems.input.blur();
            answer.resolve(['Paris']);
            await settle();

            expect(isOpen(typeahead)).toBe(false);
            expect(texts(typeahead)).toEqual([]);
        });

        it('does not search at all for a text typed just before the user left the field', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source, { debounce: '300' });
            typeahead.focus();
            type(typeahead, 'Par');

            typeahead.elems.input.blur();
            await settle(300);

            expect(source).not.toHaveBeenCalled();
        });

        it('drops an answer that arrives after the page set the value', async () => {
            const answer = deferred<string[]>();
            const typeahead = create(() => answer.promise);
            type(typeahead, 'Par');

            typeahead.value = 'London';
            answer.resolve(['Paris']);
            await settle();

            expect(isOpen(typeahead)).toBe(false);
            expect(texts(typeahead)).toEqual([]);
            expect(typeahead.elems.input.value).toBe('London');
        });

        it('drops an answer that arrives after the element left the page', async () => {
            const answer = deferred<string[]>();
            const typeahead = create(() => answer.promise);
            type(typeahead, 'Par');

            typeahead.remove();
            answer.resolve(['Paris']);
            await settle();
            document.body.append(typeahead);

            expect(texts(typeahead)).toEqual([]);
            expect(isOpen(typeahead)).toBe(false);
        });

        it('drops an answer that arrives after Escape', async () => {
            const answer = deferred<string[]>();
            const typeahead = create(() => answer.promise);
            type(typeahead, 'Par');

            press(typeahead, 'Escape');
            answer.resolve(['Paris']);
            await settle();

            expect(isOpen(typeahead)).toBe(false);
        });
    });

    describe('requests that are cancelled', () => {
        /**
         * A source that never answers by itself: it records the signal of each
         * call, and fails, as `fetch` does, when the signal is aborted.
         */
        const hanging = () => {
            const signals: AbortSignal[] = [];
            const source: TypeaheadSource<string> = (_query, signal) => {
                signals.push(signal);
                return new Promise((_resolve, reject) => {
                    signal.addEventListener('abort', () =>
                        reject(new DOMException('Aborted', 'AbortError'))
                    );
                });
            };
            return { source, signals };
        };

        it('gives the source a signal that is not aborted while the search waits', () => {
            const { source, signals } = hanging();
            const typeahead = create(source);

            type(typeahead, 'Par');

            expect(signals).toHaveLength(1);
            expect(signals[0].aborted).toBe(false);
        });

        it('aborts the request of the last text when the user types again', () => {
            const { source, signals } = hanging();
            const typeahead = create(source);

            type(typeahead, 'Par');
            type(typeahead, 'Pari');

            expect(signals).toHaveLength(2);
            expect(signals[0].aborted).toBe(true);
            expect(signals[1].aborted).toBe(false);
        });

        it('aborts the request when the text is too short to search', () => {
            const { source, signals } = hanging();
            const typeahead = create(source);
            type(typeahead, 'Par');

            type(typeahead, '');

            expect(signals[0].aborted).toBe(true);
        });

        it('does not show the failure of a request that was cancelled', async () => {
            const { source } = hanging();
            const typeahead = create(source);
            const heard = vi.fn();
            document.addEventListener('searcherror', heard);

            type(typeahead, 'Par');
            type(typeahead, 'Pari');
            await settle();

            // The new search is still waiting: nothing else is said.
            expect(messageOf(typeahead)).toBe('Searching…');
            expect(typeahead.classList.contains('is-failed')).toBe(false);
            expect(heard).not.toHaveBeenCalled();
            document.removeEventListener('searcherror', heard);
        });

        it.each([
            [
                'Escape',
                (typeahead: Typeahead<string>) => press(typeahead, 'Escape'),
            ],
            [
                'the user leaving the field',
                (typeahead: Typeahead<string>) => typeahead.elems.input.blur(),
            ],
            [
                'the page setting the value',
                (typeahead: Typeahead<string>) => {
                    typeahead.value = 'London';
                },
            ],
            [
                'the page setting the text',
                (typeahead: Typeahead<string>) => {
                    typeahead.query = 'Lon';
                },
            ],
            [
                'the field being disabled',
                (typeahead: Typeahead<string>) => {
                    typeahead.disabled = true;
                },
            ],
            [
                'the element leaving the page',
                (typeahead: Typeahead<string>) => typeahead.remove(),
            ],
        ])('aborts the request on %s', (_reason, act) => {
            const { source, signals } = hanging();
            const typeahead = create(source);
            typeahead.focus();
            type(typeahead, 'Par');

            act(typeahead);

            expect(signals[0].aborted).toBe(true);
        });

        it('does not abort a search that already answered', async () => {
            let signal!: AbortSignal;
            const typeahead = create(async (query, given) => {
                signal = given;
                return filtering(PLACES)(query, given);
            });
            type(typeahead, 'Par');
            await settle();
            expect(texts(typeahead)).toHaveLength(3);

            press(typeahead, 'Escape');

            expect(signal.aborted).toBe(false);
        });
    });

    describe('picking', () => {
        it('puts the label of the picked item in the field, closes the list and says so', async () => {
            const typeahead = create();
            const heard = listen(typeahead);
            type(typeahead, 'Par');
            await settle();

            press(typeahead, 'ArrowDown');
            press(typeahead, 'ArrowDown');
            press(typeahead, 'Enter');

            expect(typeahead.elems.input.value).toBe('Parma');
            expect(typeahead.value).toBe('Parma');
            expect(typeahead.query).toBe('Parma');
            expect(isOpen(typeahead)).toBe(false);
            expect(heard).toHaveBeenCalledTimes(1);
            expect(heard).toHaveBeenCalledWith({ value: 'Parma' });
        });

        it('picks with a click, and the field keeps the focus', async () => {
            const typeahead = create();
            const heard = listen(typeahead);
            typeahead.focus();
            type(typeahead, 'Par');
            await settle();

            options(typeahead)[2].click();

            expect(typeahead.value).toBe('Parkland');
            expect(heard).toHaveBeenCalledWith({ value: 'Parkland' });
            expect(document.activeElement).toBe(typeahead.elems.input);
        });

        it('shows the text of an object with itemLabel', async () => {
            const places = [{ name: 'Paris' }, { name: 'Parma' }];
            const typeahead = new Typeahead<{ name: string }>();
            typeahead.setAttribute('debounce', '0');
            typeahead.itemLabel = (place) => place.name;
            typeahead.source = async () => places;
            document.body.append(typeahead);

            type(typeahead as unknown as Typeahead<string>, 'Par');
            await settle();
            (
                typeahead.querySelectorAll('[role=option]')[1] as HTMLElement
            ).click();

            expect(typeahead.elems.input.value).toBe('Parma');
            expect(typeahead.value).toBe(places[1]);
        });

        it('does not pick a disabled item, and keeps the list open', async () => {
            const typeahead = create();
            typeahead.isItemDisabled = (place) => place === 'Parma';
            const heard = listen(typeahead);
            type(typeahead, 'Par');
            await settle();

            press(typeahead, 'ArrowDown');
            press(typeahead, 'ArrowDown');
            const enter = press(typeahead, 'Enter');
            options(typeahead)[1].click();

            expect(enter.defaultPrevented).toBe(true);
            expect(heard).not.toHaveBeenCalled();
            expect(typeahead.value).toBeUndefined();
            expect(isOpen(typeahead)).toBe(true);
        });

        it('skips the headings, which are not options', async () => {
            const typeahead = create(async () => [
                'France',
                'Paris',
                'Italy',
                'Parma',
            ]);
            typeahead.isItemSelectable = (item) =>
                item !== 'France' && item !== 'Italy';
            type(typeahead, 'Par');
            await settle();

            press(typeahead, 'ArrowDown');
            press(typeahead, 'ArrowDown');
            press(typeahead, 'Enter');

            expect(typeahead.value).toBe('Parma');
        });

        it('does not say anything when the item picked is already the value', async () => {
            const typeahead = create(filtering(PLACES), { 'min-length': '0' });
            typeahead.value = 'Paris';
            const heard = listen(typeahead);

            // With no minimum length the list opens on the focus, for 'Paris'.
            typeahead.elems.input.focus();
            await settle();
            press(typeahead, 'ArrowDown');
            press(typeahead, 'Enter');

            expect(typeahead.value).toBe('Paris');
            expect(heard).not.toHaveBeenCalled();
            expect(isOpen(typeahead)).toBe(false);
        });

        it('says it again when the same item is picked after typing', async () => {
            const typeahead = create();
            const heard = listen(typeahead);

            for (let times = 0; times < 2; times++) {
                type(typeahead, 'Pari');
                await settle();
                press(typeahead, 'ArrowDown');
                press(typeahead, 'Enter');
            }

            expect(heard).toHaveBeenCalledTimes(2);
        });

        it('keeps what the dropdown says inside', async () => {
            const typeahead = create();
            const heard = vi.fn();
            document.addEventListener('itemselect', heard);
            document.addEventListener('activechange', heard);
            type(typeahead, 'Par');
            await settle();

            press(typeahead, 'ArrowDown');
            press(typeahead, 'Enter');

            expect(heard).not.toHaveBeenCalled();
            document.removeEventListener('itemselect', heard);
            document.removeEventListener('activechange', heard);
        });
    });

    describe('value and text', () => {
        it('has no value until an item is picked', () => {
            const typeahead = create();

            expect(typeahead.value).toBeUndefined();
            expect(typeahead.query).toBe('');
        });

        it('forgets the value when the user types, with no valuechange', async () => {
            const typeahead = create();
            const heard = listen(typeahead);
            type(typeahead, 'Par');
            await settle();
            press(typeahead, 'ArrowDown');
            press(typeahead, 'Enter');
            heard.mockClear();

            type(typeahead, 'Pari');

            expect(typeahead.value).toBeUndefined();
            expect(typeahead.query).toBe('Pari');
            expect(heard).not.toHaveBeenCalled();
        });

        it('lets the page hear the typing through the input event of the field', () => {
            const typeahead = create();
            const heard = vi.fn();
            typeahead.addEventListener('input', heard);

            type(typeahead, 'Par');

            expect(heard).toHaveBeenCalledTimes(1);
        });

        it('shows the label of the value the page sets, and searches nothing', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);
            const heard = listen(typeahead);

            typeahead.value = 'Paris';
            await settle();

            expect(typeahead.elems.input.value).toBe('Paris');
            expect(typeahead.query).toBe('Paris');
            expect(source).not.toHaveBeenCalled();
            expect(heard).not.toHaveBeenCalled();
            expect(isOpen(typeahead)).toBe(false);
        });

        it('clears the field when the page sets no value', () => {
            const typeahead = create();
            typeahead.value = 'Paris';

            typeahead.value = undefined;

            expect(typeahead.elems.input.value).toBe('');
            expect(typeahead.value).toBeUndefined();
        });

        it('writes the text the page sets, with no value and no search', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);
            typeahead.value = 'Paris';

            typeahead.query = 'Lon';
            await settle();

            expect(typeahead.elems.input.value).toBe('Lon');
            expect(typeahead.value).toBeUndefined();
            expect(source).not.toHaveBeenCalled();
        });

        it('closes the list when the page sets the value or the text', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();
            expect(isOpen(typeahead)).toBe(true);

            typeahead.value = 'London';
            expect(isOpen(typeahead)).toBe(false);

            type(typeahead, 'Par');
            await settle();
            typeahead.query = 'x';
            expect(isOpen(typeahead)).toBe(false);
        });

        it('shows the label of the value again when itemLabel changes', () => {
            const typeahead = create();
            typeahead.value = 'Paris';

            typeahead.itemLabel = (place) => place.toUpperCase();

            expect(typeahead.elems.input.value).toBe('PARIS');
        });
    });

    describe('keyboard', () => {
        it('moves through the suggestions with the arrows, wrapping at the ends', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();
            const dropdown = dropdownOf(typeahead);

            press(typeahead, 'ArrowDown');
            expect(dropdown.activeIndex).toBe(0);
            press(typeahead, 'ArrowUp');
            expect(dropdown.activeIndex).toBe(2);
            press(typeahead, 'ArrowDown');
            expect(dropdown.activeIndex).toBe(0);
        });

        it('keeps the arrows from moving the caret in the field', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();

            expect(press(typeahead, 'ArrowDown').defaultPrevented).toBe(true);
            expect(press(typeahead, 'ArrowUp').defaultPrevented).toBe(true);
        });

        it('tells assistive technology which suggestion is active, while the list is open', async () => {
            const typeahead = create();
            const { input } = typeahead.elems;
            type(typeahead, 'Par');
            await settle();

            press(typeahead, 'ArrowDown');
            expect(input.getAttribute('aria-activedescendant')).toBe(
                options(typeahead)[0].id
            );

            press(typeahead, 'Escape');
            expect(input.hasAttribute('aria-activedescendant')).toBe(false);
            expect(input.getAttribute('aria-expanded')).toBe('false');
        });

        it('lets Enter go on when no suggestion is active', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();

            expect(press(typeahead, 'Enter').defaultPrevented).toBe(false);
        });

        it('keeps Enter from submitting a form when it picks', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();
            press(typeahead, 'ArrowDown');

            expect(press(typeahead, 'Enter').defaultPrevented).toBe(true);
        });

        it('closes the list with Escape, and the text stays', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();

            const escape = press(typeahead, 'Escape');

            expect(isOpen(typeahead)).toBe(false);
            expect(typeahead.elems.input.value).toBe('Par');
            expect(escape.defaultPrevented).toBe(true);
        });

        it('closes the message with Escape too', async () => {
            const typeahead = create();
            type(typeahead, 'zzz');
            await settle();

            press(typeahead, 'Escape');

            expect(isOpen(typeahead)).toBe(false);
            expect(statusOf(typeahead)).toBe('');
        });

        it('does not let that Escape reach what the typeahead is in, but lets the next one', async () => {
            const typeahead = create();
            const outside = vi.fn();
            document.body.addEventListener('keydown', outside);
            type(typeahead, 'Par');
            await settle();

            press(typeahead, 'Escape');
            expect(outside).not.toHaveBeenCalled();

            press(typeahead, 'Escape');
            expect(outside).toHaveBeenCalledTimes(1);
            document.body.removeEventListener('keydown', outside);
        });

        it('opens the suggestions again for the text there is with an arrow', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);
            type(typeahead, 'Par');
            await settle();
            press(typeahead, 'Escape');
            expect(isOpen(typeahead)).toBe(false);

            press(typeahead, 'ArrowDown');
            await settle();

            expect(source).toHaveBeenCalledTimes(2);
            expect(isOpen(typeahead)).toBe(true);
            expect(texts(typeahead)).toHaveLength(3);
        });

        it('does not open anything with an arrow when the text is too short', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);

            press(typeahead, 'ArrowDown');
            await settle();

            expect(source).not.toHaveBeenCalled();
            expect(isOpen(typeahead)).toBe(false);
        });

        it('closes the list when the user leaves the field', async () => {
            const typeahead = create();
            typeahead.focus();
            type(typeahead, 'Par');
            await settle();

            typeahead.elems.input.blur();

            expect(isOpen(typeahead)).toBe(false);
        });

        it('opens the list on the focus to show everything, with no minimum length', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source, { 'min-length': '0' });

            typeahead.elems.input.focus();
            await settle();

            expect(source).toHaveBeenCalledWith('', expect.any(AbortSignal));
            expect(texts(typeahead)).toEqual(PLACES);
            expect(isOpen(typeahead)).toBe(true);
        });

        it('does not open the list on the focus when there is a minimum length', async () => {
            const source = vi.fn(filtering(PLACES));
            const typeahead = create(source);
            // Text long enough to search, which the focus alone does not do.
            typeahead.query = 'Par';

            typeahead.elems.input.focus();
            await settle();

            expect(source).not.toHaveBeenCalled();
            expect(isOpen(typeahead)).toBe(false);
        });

        it('ignores the keys when it is disabled', async () => {
            const typeahead = create();
            type(typeahead, 'Par');
            await settle();
            typeahead.disabled = true;

            const arrow = press(typeahead, 'ArrowDown');

            expect(arrow.defaultPrevented).toBe(false);
            expect(dropdownOf(typeahead).activeIndex).toBe(-1);
        });
    });

    describe('flip', () => {
        /**
         * A typeahead low in a short viewport: 40px under its field, 330px over
         * it, and the list takes 150px. jsdom has no layout, so it is said.
         */
        const lowInTheViewport = (
            attrs: Record<string, string> = {}
        ): Typeahead<string> => {
            Object.defineProperty(document.documentElement, 'clientHeight', {
                configurable: true,
                value: 400,
            });
            const typeahead = create(undefined, attrs);
            typeahead.elems.field.getBoundingClientRect = () =>
                ({ top: 330, bottom: 360, left: 0, width: 200 }) as DOMRect;
            Object.defineProperty(dropdownOf(typeahead), 'offsetHeight', {
                configurable: true,
                value: 150,
            });
            return typeahead;
        };

        it('is off by default: the list stays under the field, though there is room above', async () => {
            const typeahead = lowInTheViewport();

            type(typeahead, 'Par');
            await settle();

            expect(typeahead.flip).toBe(false);
            expect(typeahead.hasAttribute('flip')).toBe(false);
            expect(dropdownOf(typeahead).flip).toBe(false);
            expect(texts(typeahead)).toHaveLength(3);
            expect(dropdownOf(typeahead).classList.contains('is-above')).toBe(
                false
            );
            expect(dropdownOf(typeahead).style.top).toBe('360px');
        });

        it('goes above the field when it is on and the list does not fit under it', async () => {
            const typeahead = lowInTheViewport();
            typeahead.flip = true;

            type(typeahead, 'Par');
            await settle();

            expect(typeahead.flip).toBe(true);
            expect(dropdownOf(typeahead).flip).toBe(true);
            expect(texts(typeahead)).toHaveLength(3);
            expect(dropdownOf(typeahead).classList.contains('is-above')).toBe(
                true
            );
        });

        it('is the flip attribute, which can be in the markup', async () => {
            const typeahead = lowInTheViewport({ flip: '' });

            type(typeahead, 'Par');
            await settle();

            expect(typeahead.flip).toBe(true);
            expect(dropdownOf(typeahead).classList.contains('is-above')).toBe(
                true
            );

            typeahead.flip = false;
            expect(typeahead.hasAttribute('flip')).toBe(false);
        });

        it('puts the list where it goes when it changes while it is open', async () => {
            const typeahead = lowInTheViewport();
            type(typeahead, 'Par');
            await settle();
            expect(dropdownOf(typeahead).classList.contains('is-above')).toBe(
                false
            );

            typeahead.flip = true;
            expect(dropdownOf(typeahead).classList.contains('is-above')).toBe(
                true
            );

            typeahead.removeAttribute('flip');
            expect(dropdownOf(typeahead).classList.contains('is-above')).toBe(
                false
            );
        });

        it('puts its message above the field too, when it is on', async () => {
            const typeahead = lowInTheViewport({ flip: '' });

            type(typeahead, 'zzz');
            await settle();

            expect(messageOf(typeahead)).toBe('No matches');
            expect(dropdownOf(typeahead).classList.contains('is-above')).toBe(
                true
            );
        });
    });
});
