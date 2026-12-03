// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LayersFilter } from '@/widgets/layersFilter';
import type {
    LayersFilterChangeDetail,
    LayersFilterItem,
    LayersFilterItemChangeDetail,
} from '@/widgets/layersFilter';

const stations: LayersFilterItem = {
    id: 'stations',
    label: 'Stations',
    min: -40,
    max: 40,
    unit: '°C',
    colors: ['#000000', '#ffffff'],
};

const quakes: LayersFilterItem = {
    id: 'quakes',
    label: 'Quakes',
    min: 1,
    max: 7,
    step: 0.1,
    unit: 'M',
};

/** A filter in the page, with the items it is given. */
const create = (
    items: LayersFilterItem[] = [stations, quakes]
): LayersFilter => {
    const filter = new LayersFilter();
    filter.items = items;
    return document.body.appendChild(filter);
};

/** The user picks an item in the field. */
const pick = (filter: LayersFilter, item: LayersFilterItem): void => {
    const picked = filter.items.find(({ id }) => id === item.id);
    filter.elems.select.dispatchEvent(
        new CustomEvent('valuechange', {
            detail: { value: picked },
            bubbles: true,
        })
    );
};

/** What the page hears of the filter: the `detail` of each event of that name. */
const listen = <T>(filter: LayersFilter, name: string): T[] => {
    const details: T[] = [];
    filter.addEventListener(name, (event) =>
        details.push((event as CustomEvent<T>).detail)
    );
    return details;
};

/** The user sets the slider and presses Apply. */
const applyRange = (
    filter: LayersFilter,
    lower: number,
    upper: number
): void => {
    filter.elems.slider.lowerValue = lower;
    filter.elems.slider.upperValue = upper;
    filter.elems.apply.click();
};

/** The lines of the list of the items that are filtered. */
const activeLines = (filter: LayersFilter): string[] =>
    [...filter.elems.list.querySelectorAll('.layers-filter__active-text')].map(
        (line) => line.textContent ?? ''
    );

afterEach(() => {
    document.body.replaceChildren();
});

describe('LayersFilter', () => {
    describe('at the start', () => {
        it('offers its items in the field, and has none picked', () => {
            const filter = create();
            const { select } = filter.elems;

            expect(select.items.map(({ id }) => id)).toEqual([
                'stations',
                'quakes',
            ]);
            expect(select.value).toBeUndefined();
            expect(filter.picked).toBeNull();
        });

        it('says what the field is for, in English', () => {
            const { select } = create().elems;

            expect(select.getAttribute('label')).toBe(
                'Choose a layer to filter'
            );
            expect(select.getAttribute('placeholder')).toBe('Choose a layer');
        });

        it('has no slider, no buttons and no list of filters', () => {
            const { controls, active } = create().elems;

            expect(controls.hidden).toBe(true);
            expect(active.hidden).toBe(true);
        });

        it('shows the items it was given before it was in the page', () => {
            const filter = new LayersFilter();
            filter.items = [stations];

            document.body.append(filter);

            expect(filter.elems.select.items.map(({ id }) => id)).toEqual([
                'stations',
            ]);
        });

        it('names the items by their label', () => {
            const { select } = create().elems;

            expect(select.itemLabel(select.items[0])).toBe('Stations');
        });
    });

    describe('when the user picks an item', () => {
        it('shows the slider and the buttons, and says so', () => {
            const filter = create();
            const heard = listen<LayersFilterItemChangeDetail>(
                filter,
                'itemchange'
            );

            pick(filter, stations);

            expect(filter.elems.controls.hidden).toBe(false);
            expect(filter.picked).toBe('stations');
            expect(filter.elems.select.value?.id).toBe('stations');
            expect(heard).toEqual([{ id: 'stations' }]);
        });

        it('does not let the event of the field out: the filter has its own', () => {
            const filter = create();
            const outside = vi.fn();
            document.body.addEventListener('valuechange', outside);

            pick(filter, stations);

            expect(outside).not.toHaveBeenCalled();
        });

        it('sets the slider to the whole range of its number, with its step', () => {
            const filter = create();

            pick(filter, quakes);

            const { slider } = filter.elems;
            expect([slider.min, slider.max, slider.step]).toEqual([1, 7, 0.1]);
            expect([slider.lowerValue, slider.upperValue]).toEqual([1, 7]);
        });

        it('has a step of 1 when the item says none', () => {
            const filter = create();

            pick(filter, stations);

            expect(filter.elems.slider.step).toBe(1);
        });

        it('names the two numbers with what the item is measured in', () => {
            const filter = create();

            pick(filter, stations);

            const { slider, lowerLabel, upperLabel } = filter.elems;
            expect(slider.lowerLabel).toBe('Minimum value (°C)');
            expect(slider.upperLabel).toBe('Maximum value (°C)');
            expect(lowerLabel.textContent).toBe('Minimum value (°C)');
            expect(upperLabel.textContent).toBe('Maximum value (°C)');
        });

        it('names them without a unit when the item has none', () => {
            const filter = create([
                { id: 'plain', label: 'Plain', min: 0, max: 10 },
            ]);

            pick(filter, { id: 'plain', label: 'Plain', min: 0, max: 10 });

            expect(filter.elems.lowerLabel.textContent).toBe('Minimum value');
        });

        it('has a slider with two thumbs: the range of the item', () => {
            const filter = create();

            expect(filter.elems.slider.thumbs).toBe('both');
        });

        it('puts the colours of the item on the track, and the default track when it has none', () => {
            const filter = create();

            pick(filter, stations);
            expect(filter.elems.slider.colors).toEqual(stations.colors);

            pick(filter, quakes);
            expect(filter.elems.slider.colors).toEqual([]);
        });

        it('does not filter anything: that is what Apply is for', () => {
            const filter = create();
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );

            pick(filter, stations);

            expect(heard).toEqual([]);
        });
    });

    describe('pick()', () => {
        it('picks an item as the user does, and dispatches nothing', () => {
            const filter = create();
            const heard = listen<LayersFilterItemChangeDetail>(
                filter,
                'itemchange'
            );

            filter.pick('quakes');

            expect(filter.picked).toBe('quakes');
            expect(filter.elems.select.value?.id).toBe('quakes');
            expect(filter.elems.controls.hidden).toBe(false);
            expect(heard).toEqual([]);
        });

        it('picks none for null, and ignores an id that is not an item', () => {
            const filter = create();
            filter.pick('quakes');

            filter.pick('nothing');
            expect(filter.picked).toBe('quakes');

            filter.pick(null);
            expect(filter.picked).toBeNull();
            expect(filter.elems.controls.hidden).toBe(true);
        });

        it('works before the filter is in the page', () => {
            const filter = new LayersFilter();
            filter.items = [stations];

            filter.pick('stations');
            document.body.append(filter);

            expect(filter.picked).toBe('stations');
        });
    });

    describe('Apply', () => {
        it('says the range of the slider, for the item that is picked', () => {
            const filter = create();
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );
            pick(filter, stations);

            applyRange(filter, -10, 20);

            expect(heard).toEqual([
                { id: 'stations', filter: { lower: -10, upper: 20 } },
            ]);
        });

        it('lists the item with its range, and the unit', () => {
            const filter = create();
            pick(filter, stations);

            applyRange(filter, 0, 30);

            expect(filter.elems.active.hidden).toBe(false);
            expect(activeLines(filter)).toEqual(['Stations: 0 to 30 °C']);
        });

        it('does nothing without an item that is picked', () => {
            const filter = create();
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );

            filter.elems.apply.click();

            expect(heard).toEqual([]);
        });

        it('keeps the filter of each item when another is picked', () => {
            const filter = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            pick(filter, quakes);
            applyRange(filter, 2, 5);
            pick(filter, stations);

            expect(activeLines(filter)).toEqual([
                'Stations: 0 to 30 °C',
                'Quakes: 2 to 5 M',
            ]);
            expect([
                filter.elems.slider.lowerValue,
                filter.elems.slider.upperValue,
            ]).toEqual([0, 30]);
        });

        it('does not keep what was on the slider and not applied when another item is picked', () => {
            const filter = create();
            pick(filter, stations);
            filter.elems.slider.lowerValue = 10;

            pick(filter, quakes);
            pick(filter, stations);

            expect(filter.elems.slider.lowerValue).toBe(-40);
        });
    });

    describe('Reset', () => {
        it('takes the filter off the item and says so, with the slider at the whole range', () => {
            const filter = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );

            filter.elems.reset.click();

            expect(heard).toEqual([{ id: 'stations', filter: null }]);
            expect([
                filter.elems.slider.lowerValue,
                filter.elems.slider.upperValue,
            ]).toEqual([-40, 40]);
            expect(filter.elems.active.hidden).toBe(true);
        });

        it('says nothing when the item was not filtered, but puts the slider at the whole range', () => {
            const filter = create();
            pick(filter, stations);
            filter.elems.slider.lowerValue = 10;
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );

            filter.elems.reset.click();

            expect(heard).toEqual([]);
            expect(filter.elems.slider.lowerValue).toBe(-40);
        });

        it('does not touch the filters of the other items', () => {
            const filter = create();
            pick(filter, quakes);
            applyRange(filter, 2, 5);
            pick(filter, stations);

            filter.elems.reset.click();

            expect(activeLines(filter)).toEqual(['Quakes: 2 to 5 M']);
        });
    });

    describe('the button of a filter in the list', () => {
        /** The buttons that remove a filter, one for each line of the list. */
        const removeButtons = (filter: LayersFilter): HTMLElement[] => [
            ...filter.elems.list.querySelectorAll<HTMLElement>(
                '.button-component'
            ),
        ];

        it('has a hint that says which filter it removes', () => {
            const filter = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            expect(removeButtons(filter)[0].title).toBe(
                'Remove the filter of Stations'
            );
        });

        it('removes that filter and says so, whether the item is picked or not', () => {
            const filter = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);
            pick(filter, quakes);
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );

            removeButtons(filter)[0].click();

            expect(heard).toEqual([{ id: 'stations', filter: null }]);
            expect(activeLines(filter)).toEqual([]);
        });

        it('puts the slider at the whole range when the item is the picked one', () => {
            const filter = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            removeButtons(filter)[0].click();

            expect(filter.elems.slider.lowerValue).toBe(-40);
        });
    });

    describe('setFilter()', () => {
        it('lists the filter the page says, and dispatches nothing', () => {
            const filter = create();
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );

            filter.setFilter('stations', { lower: 0, upper: 30 });

            expect(activeLines(filter)).toEqual(['Stations: 0 to 30 °C']);
            expect(heard).toEqual([]);
        });

        it('puts the slider at that range when the item is the one that is picked', () => {
            const filter = create();
            pick(filter, stations);

            filter.setFilter('stations', { lower: 5, upper: 15 });

            expect([
                filter.elems.slider.lowerValue,
                filter.elems.slider.upperValue,
            ]).toEqual([5, 15]);
        });

        it('shows that range when the item is picked later', () => {
            const filter = create();
            filter.setFilter('stations', { lower: 5, upper: 15 });

            pick(filter, stations);

            expect(filter.elems.slider.lowerValue).toBe(5);
        });

        it('takes the filter off for null, and the slider goes to the whole range', () => {
            const filter = create();
            pick(filter, stations);
            filter.setFilter('stations', { lower: 5, upper: 15 });

            filter.setFilter('stations', null);

            expect(activeLines(filter)).toEqual([]);
            expect(filter.elems.slider.lowerValue).toBe(-40);
        });

        it('is shown when it is set before the filter is in the page', () => {
            const filter = new LayersFilter();
            filter.items = [stations];
            filter.setFilter('stations', { lower: 0, upper: 30 });

            document.body.append(filter);

            expect(activeLines(filter)).toEqual(['Stations: 0 to 30 °C']);
        });

        it('leaves out the filter of an id that is not an item', () => {
            const filter = create();

            filter.setFilter('nothing', { lower: 0, upper: 1 });

            expect(activeLines(filter)).toEqual([]);
        });
    });

    describe('setDisabled()', () => {
        it('turns off the slider and the buttons of the item that is picked, and on again', () => {
            const filter = create();
            pick(filter, stations);

            filter.setDisabled('stations', true);
            const { slider, lowerInput, upperInput, apply, reset } =
                filter.elems;
            const controls = [slider, lowerInput, upperInput, apply, reset];
            expect(filter.elems.controls.hidden).toBe(false);
            expect(controls.map((control) => control.disabled)).toEqual([
                true,
                true,
                true,
                true,
                true,
            ]);
            expect(apply.elems.control.matches(':disabled')).toBe(true);
            expect(slider.elems.lowerRange.matches(':disabled')).toBe(true);

            filter.setDisabled('stations', false);
            expect(controls.map((control) => control.disabled)).toEqual([
                false,
                false,
                false,
                false,
                false,
            ]);
        });

        it('has them off when the item is picked later', () => {
            const filter = create();
            filter.setDisabled('stations', true);

            pick(filter, stations);

            expect(filter.elems.slider.disabled).toBe(true);

            pick(filter, quakes);
            expect(filter.elems.slider.disabled).toBe(false);
        });

        it('does not touch the controls when it is another item', () => {
            const filter = create();
            pick(filter, stations);

            filter.setDisabled('quakes', true);

            expect(filter.elems.slider.disabled).toBe(false);
        });

        it('leaves the filters that were applied as they are', () => {
            const filter = create();
            pick(filter, stations);
            applyRange(filter, 0, 30);

            filter.setDisabled('stations', true);

            expect(activeLines(filter)).toEqual(['Stations: 0 to 30 °C']);
        });
    });

    describe('items', () => {
        it('keeps picked the item that is still there when they change', () => {
            const filter = create();
            pick(filter, stations);

            filter.items = [{ ...stations, max: 50 }, quakes];

            expect(filter.picked).toBe('stations');
            expect(filter.elems.slider.max).toBe(50);
        });

        it('has none picked when the one that was is gone', () => {
            const filter = create();
            pick(filter, stations);

            filter.items = [quakes];

            expect(filter.picked).toBeNull();
            expect(filter.elems.controls.hidden).toBe(true);
        });

        it('lists only the filters of the items there are', () => {
            const filter = create();
            filter.setFilter('stations', { lower: 0, upper: 30 });

            filter.items = [quakes];

            expect(activeLines(filter)).toEqual([]);
        });
    });

    describe('texts', () => {
        it('are translated by the page, and what it leaves out keeps its default', () => {
            const filter = create();
            pick(filter, stations);
            filter.setFilter('stations', { lower: 0, upper: 30 });

            filter.texts = {
                itemLabel: 'Choisir une couche',
                itemPlaceholder: 'Une couche',
                apply: 'Appliquer',
                reset: 'Réinitialiser',
                activeHeading: 'Filtres actifs',
                lowerLabel: (unit) => `Minimum (${unit})`,
                range: (lower, upper, unit) => `de ${lower} à ${upper} ${unit}`,
                removeTitle: (label) => `Retirer le filtre de ${label}`,
            };

            const { select, apply, reset, heading, lowerLabel } = filter.elems;
            expect(select.getAttribute('label')).toBe('Choisir une couche');
            expect(select.getAttribute('placeholder')).toBe('Une couche');
            expect([apply.text, reset.text]).toEqual([
                'Appliquer',
                'Réinitialiser',
            ]);
            expect(heading.textContent).toBe('Filtres actifs');
            expect(lowerLabel.textContent).toBe('Minimum (°C)');
            expect(filter.elems.upperLabel.textContent).toBe(
                'Maximum value (°C)'
            );
            expect(activeLines(filter)).toEqual(['Stations: de 0 à 30 °C']);
            expect(
                filter.elems.list.querySelector<HTMLElement>(
                    '.button-component'
                )?.title
            ).toBe('Retirer le filtre de Stations');
        });

        it('are in English by default: the buttons and the heading', () => {
            const { apply, reset, heading } = create().elems;

            expect([apply.text, reset.text]).toEqual(['Apply', 'Reset']);
            expect(heading.textContent).toBe('Active filters');
        });

        it('can be set before the filter is in the page', () => {
            const filter = new LayersFilter();
            filter.texts = { apply: 'Appliquer' };

            document.body.append(filter);

            expect(filter.elems.apply.text).toBe('Appliquer');
        });
    });

    describe('slots', () => {
        it('puts what is added to the notice slot between the field and the controls, and the rest at the end', () => {
            const filter = new LayersFilter();
            const notice = document.createElement('p');
            notice.slot = 'notice';
            const footer = document.createElement('small');
            filter.append(notice, footer);

            document.body.append(filter);

            const position = (node: Element): number =>
                [...filter.children].findIndex(
                    (child) => child === node || child.contains(node)
                );
            expect(position(notice)).toBeGreaterThan(
                position(filter.elems.select)
            );
            expect(position(notice)).toBeLessThan(
                position(filter.elems.controls)
            );
            expect(position(footer)).toBeGreaterThan(
                position(filter.elems.active)
            );
        });
    });

    describe('an item with one thumb', () => {
        const upTo: LayersFilterItem = {
            id: 'up-to',
            label: 'Up to',
            min: 0,
            max: 50,
            thumbs: 'upper',
        };
        const from: LayersFilterItem = {
            id: 'from',
            label: 'From',
            min: 0,
            max: 50,
            thumbs: 'lower',
        };

        it('has both thumbs unless the item says otherwise', () => {
            const filter = create();

            pick(filter, stations);

            expect(filter.elems.slider.thumbs).toBe('both');
            expect(filter.elems.lowerGroup.hidden).toBe(false);
            expect(filter.elems.upperGroup.hidden).toBe(false);
        });

        it('has the upper thumb, and only its number', () => {
            const filter = create([upTo, from]);

            pick(filter, upTo);

            expect(filter.elems.slider.thumbs).toBe('upper');
            expect(filter.elems.lowerGroup.hidden).toBe(true);
            expect(filter.elems.upperGroup.hidden).toBe(false);
        });

        it('has the lower thumb, and only its number', () => {
            const filter = create([upTo, from]);

            pick(filter, from);

            expect(filter.elems.slider.thumbs).toBe('lower');
            expect(filter.elems.lowerGroup.hidden).toBe(false);
            expect(filter.elems.upperGroup.hidden).toBe(true);
        });

        it('says a range from the least up to the thumb', () => {
            const filter = create([upTo, from]);
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );
            pick(filter, upTo);

            filter.elems.slider.upperValue = 30;
            filter.elems.apply.click();

            expect(heard).toEqual([
                { id: 'up-to', filter: { lower: 0, upper: 30 } },
            ]);
        });

        it('says a range from the thumb up to the greatest', () => {
            const filter = create([upTo, from]);
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );
            pick(filter, from);

            filter.elems.slider.lowerValue = 20;
            filter.elems.apply.click();

            expect(heard).toEqual([
                { id: 'from', filter: { lower: 20, upper: 50 } },
            ]);
        });

        it('shows the thumb where the filter the page set puts it', () => {
            const filter = create([upTo, from]);
            filter.setFilter('up-to', { lower: 0, upper: 35 });
            filter.setFilter('from', { lower: 15, upper: 50 });

            pick(filter, upTo);
            expect(filter.elems.slider.upperValue).toBe(35);
            expect(filter.elems.upperInput.value).toBe('35');

            pick(filter, from);
            expect(filter.elems.slider.lowerValue).toBe(15);
            expect(filter.elems.lowerInput.value).toBe('15');
        });

        it('shows both numbers again when an item with both thumbs is picked', () => {
            const filter = create([upTo, stations]);
            pick(filter, upTo);

            pick(filter, stations);

            expect(filter.elems.lowerGroup.hidden).toBe(false);
            expect(filter.elems.upperGroup.hidden).toBe(false);
        });
    });

    describe('the numbers of the thumbs', () => {
        /** The user types `text` in a number field and leaves it. */
        const type = (input: HTMLInputElement, text: string): void => {
            input.value = text;
            input.dispatchEvent(new Event('blur'));
        };

        it('are where the thumbs are, with the range of the item', () => {
            const filter = create();

            pick(filter, stations);

            const { lowerInput, upperInput } = filter.elems;
            expect(lowerInput.type).toBe('number');
            expect([lowerInput.min, lowerInput.max, lowerInput.step]).toEqual([
                '-40',
                '40',
                '1',
            ]);
            expect([lowerInput.value, upperInput.value]).toEqual(['-40', '40']);
        });

        it('have a hint that says how they are applied', () => {
            const filter = create();

            expect(filter.elems.lowerInput.title).toBe(
                'Press Enter or click outside to apply the minimum value'
            );
            expect(filter.elems.upperInput.title).toBe(
                'Press Enter or click outside to apply the maximum value'
            );
        });

        it('follow the thumbs when the user moves one', () => {
            const filter = create();
            pick(filter, stations);
            const { lowerRange } = filter.elems.slider.elems;

            lowerRange.value = '-10';
            lowerRange.dispatchEvent(new Event('input', { bubbles: true }));

            expect(filter.elems.lowerInput.value).toBe('-10');
        });

        it('move their thumb when the field loses the focus', () => {
            const filter = create();
            pick(filter, stations);

            type(filter.elems.lowerInput, '-25');

            expect(filter.elems.slider.lowerValue).toBe(-25);
            expect(filter.elems.slider.elems.lowerRange.value).toBe('-25');
        });

        it('are applied with Enter, and the field is left', () => {
            const filter = create();
            pick(filter, stations);
            const { upperInput } = filter.elems;
            upperInput.value = '30';
            const blur = vi.spyOn(upperInput, 'blur');

            upperInput.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
            );

            expect(filter.elems.slider.upperValue).toBe(30);
            expect(blur).toHaveBeenCalled();
        });

        it('do nothing with another key', () => {
            const filter = create();
            pick(filter, stations);
            const { upperInput } = filter.elems;
            upperInput.value = '30';

            upperInput.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'a' })
            );

            expect(filter.elems.slider.upperValue).toBe(40);
        });

        it('stay inside the range and not past the other thumb', () => {
            const filter = create();
            pick(filter, stations);
            filter.elems.slider.lowerValue = 10;

            type(filter.elems.upperInput, '-30');
            expect(filter.elems.slider.upperValue).toBe(10);
            expect(filter.elems.upperInput.value).toBe('10');

            type(filter.elems.lowerInput, '-99');
            expect(filter.elems.slider.lowerValue).toBe(-40);
            expect(filter.elems.lowerInput.value).toBe('-40');
        });

        it('go back to where the thumb is when the field is empty', () => {
            const filter = create();
            pick(filter, stations);
            filter.elems.slider.lowerValue = 10;

            type(filter.elems.lowerInput, '');

            expect(filter.elems.slider.lowerValue).toBe(10);
            expect(filter.elems.lowerInput.value).toBe('10');
        });

        it('give the range that Apply says', () => {
            const filter = create();
            pick(filter, stations);
            const heard = listen<LayersFilterChangeDetail>(
                filter,
                'filterchange'
            );

            type(filter.elems.lowerInput, '0');
            type(filter.elems.upperInput, '20');
            filter.elems.apply.click();

            expect(heard).toEqual([
                { id: 'stations', filter: { lower: 0, upper: 20 } },
            ]);
        });
    });
});
