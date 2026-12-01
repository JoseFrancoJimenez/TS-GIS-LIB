// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Legend } from '@/widgets/legend/legend';
import type { LegendLayer } from '@/widgets/legend';

/** A layer with everything, one that is off, and one with a single entry. */
const layers = (): LegendLayer[] => [
    {
        id: 'roads',
        label: 'Roads',
        icon: 'fa-solid fa-road',
        sublabel: 'The national network.',
        entries: [
            { label: 'Highway', color: 'red' },
            {
                label: 'Street',
                sublabel: 'Under 50 km/h',
                symbol: '/street.svg',
            },
        ],
    },
    { id: 'rivers', label: 'Rivers', visible: false },
    { id: 'lakes', label: 'Lakes', entries: [{ label: 'Lake' }] },
];

const create = (given: LegendLayer[] = layers()): Legend => {
    const legend = new Legend();
    legend.layers = given;
    return document.body.appendChild(legend);
};

const cards = (legend: Legend): HTMLDetailsElement[] => [
    ...legend.querySelectorAll<HTMLDetailsElement>('details'),
];

/** The card of a layer, by the label it shows. */
const cardOf = (legend: Legend, label: string): HTMLDetailsElement => {
    const found = cards(legend).find(
        (card) => card.querySelector('summary')?.textContent?.trim() === label
    );
    if (!found) throw new Error(`No card for ${label}`);
    return found;
};

const labelsOf = (legend: Legend): string[] =>
    cards(legend).map(
        (card) => card.querySelector('summary')?.textContent?.trim() ?? ''
    );

afterEach(() => {
    document.body.innerHTML = '';
});

describe('Legend', () => {
    describe('the cards', () => {
        it('has a card for each layer, in the order they are given', () => {
            const legend = create();

            expect(labelsOf(legend)).toEqual(['Roads', 'Rivers', 'Lakes']);
        });

        it('hides the card of a layer that says it is not visible', () => {
            const legend = create();

            expect(cards(legend).map((card) => card.hidden)).toEqual([
                false,
                true,
                false,
            ]);
        });

        it('draws the layers it was given before it was in the page', () => {
            const legend = new Legend();
            legend.layers = layers();
            expect(legend.children).toHaveLength(0);

            document.body.append(legend);

            expect(cards(legend)).toHaveLength(3);
        });

        it('has no cards for no layers', () => {
            const legend = create([]);

            expect(cards(legend)).toHaveLength(0);
        });

        it('starts with every card closed', () => {
            const legend = create();

            expect(cards(legend).some((card) => card.open)).toBe(false);
        });

        it('says the text of a layer as text, not as markup', () => {
            const legend = create([{ id: 'x', label: '<b>Bold</b>' }]);

            expect(legend.querySelector('b')).toBeNull();
            expect(labelsOf(legend)).toEqual(['<b>Bold</b>']);
        });
    });

    describe('what a card has', () => {
        it('has an icon that assistive technology skips', () => {
            const legend = create();
            const icon = cardOf(legend, 'Roads').querySelector('summary > i');

            expect(icon?.classList.contains('fa-road')).toBe(true);
            expect(icon?.getAttribute('aria-hidden')).toBe('true');
        });

        it('has no icon when the layer has none', () => {
            const legend = create();

            expect(cardOf(legend, 'Lakes').querySelector('i')).toBeNull();
        });

        it('has the sublabel of the layer inside the card', () => {
            const legend = create();

            expect(cardOf(legend, 'Roads').textContent).toContain(
                'The national network.'
            );
        });

        it('has a line for each entry', () => {
            const legend = create();
            const entries = cardOf(legend, 'Roads').querySelectorAll('li');

            expect(
                [...entries].map((entry) => entry.textContent?.trim())
            ).toEqual(['Highway', 'StreetUnder 50 km/h']);
        });

        it('draws the symbol of an entry as an image with no description', () => {
            const legend = create();
            const image = cardOf(legend, 'Roads').querySelector('li img');

            expect(image?.getAttribute('src')).toBe('/street.svg');
            expect(image?.getAttribute('alt')).toBe('');
        });

        it('draws the color of an entry as a swatch', () => {
            const legend = create();
            const swatch = cardOf(legend, 'Roads').querySelector<HTMLElement>(
                'li .legend__swatch'
            );

            expect(swatch?.style.backgroundColor).toBe('red');
            expect(swatch?.getAttribute('aria-hidden')).toBe('true');
        });

        it('draws an entry with neither symbol nor color as a swatch of the default color', () => {
            const legend = create();
            const swatch = cardOf(legend, 'Lakes').querySelector<HTMLElement>(
                'li .legend__swatch'
            );

            expect(swatch).not.toBeNull();
            expect(swatch?.style.backgroundColor).toBe('');
        });

        it('has no list when the layer has no entries', () => {
            const legend = create();

            expect(cardOf(legend, 'Rivers').querySelector('ul')).toBeNull();
        });
    });

    describe('setVisible()', () => {
        it('hides and shows the card of a layer', () => {
            const legend = create();

            legend.setVisible('roads', false);
            expect(cardOf(legend, 'Roads').hidden).toBe(true);

            legend.setVisible('roads', true);
            expect(cardOf(legend, 'Roads').hidden).toBe(false);
        });

        it('shows a layer that was not visible', () => {
            const legend = create();

            legend.setVisible('rivers', true);

            expect(cardOf(legend, 'Rivers').hidden).toBe(false);
        });

        it('keeps a card open while it is hidden', () => {
            const legend = create();
            cardOf(legend, 'Roads').open = true;

            legend.setVisible('roads', false);
            legend.setVisible('roads', true);

            expect(cardOf(legend, 'Roads').open).toBe(true);
        });

        it('ignores a layer that is not there', () => {
            const legend = create();

            expect(() => legend.setVisible('nope', false)).not.toThrow();
            expect(labelsOf(legend)).toEqual(['Roads', 'Rivers', 'Lakes']);
        });

        it('works before the legend is in the page', () => {
            const legend = new Legend();
            legend.layers = layers();
            legend.setVisible('rivers', true);

            document.body.append(legend);

            expect(cardOf(legend, 'Rivers').hidden).toBe(false);
        });
    });

    describe('order', () => {
        it('has the ids of the layers, from the top', () => {
            const legend = create();

            expect(legend.order).toEqual(['roads', 'rivers', 'lakes']);
        });

        it('puts the cards in the order it is given', () => {
            const legend = create();

            legend.order = ['lakes', 'roads', 'rivers'];

            expect(labelsOf(legend)).toEqual(['Lakes', 'Roads', 'Rivers']);
            expect(legend.order).toEqual(['lakes', 'roads', 'rivers']);
        });

        it('keeps the cards, and so what they were showing', () => {
            const legend = create();
            const roads = cardOf(legend, 'Roads');
            roads.open = true;

            legend.order = ['lakes', 'rivers', 'roads'];

            expect(cardOf(legend, 'Roads')).toBe(roads);
            expect(roads.open).toBe(true);
        });

        it('puts the layers it does not name after the ones it does, as they were', () => {
            const legend = create();

            legend.order = ['lakes'];

            expect(legend.order).toEqual(['lakes', 'roads', 'rivers']);
        });

        it('ignores ids that are not layers', () => {
            const legend = create();

            legend.order = ['nope', 'lakes', 'roads', 'rivers'];

            expect(legend.order).toEqual(['lakes', 'roads', 'rivers']);
        });

        it('is the order the layers were given in before the legend is in the page', () => {
            const legend = new Legend();
            legend.layers = layers();
            legend.order = ['rivers', 'lakes', 'roads'];

            document.body.append(legend);

            expect(labelsOf(legend)).toEqual(['Rivers', 'Lakes', 'Roads']);
        });
    });

    describe('layers', () => {
        it('has the layers as they are now: in order, and which are shown', () => {
            const legend = create();
            legend.order = ['lakes', 'roads', 'rivers'];
            legend.setVisible('rivers', true);

            expect(
                legend.layers.map(({ id, visible }) => [id, visible])
            ).toEqual([
                ['lakes', true],
                ['roads', true],
                ['rivers', true],
            ]);
        });

        it('is a copy: changing it does not change the legend', () => {
            const legend = create();

            legend.layers[0].label = 'Changed';
            legend.layers.pop();

            expect(labelsOf(legend)).toEqual(['Roads', 'Rivers', 'Lakes']);
            expect(legend.layers).toHaveLength(3);
        });

        it('replaces the cards when it is given again', () => {
            const legend = create();
            const before = cardOf(legend, 'Roads');

            legend.layers = [{ id: 'roads', label: 'Roads' }];

            expect(cards(legend)).toHaveLength(1);
            expect(cardOf(legend, 'Roads')).not.toBe(before);
        });
    });
});
