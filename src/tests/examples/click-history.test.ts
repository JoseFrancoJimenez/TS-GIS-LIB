// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { ClickHistory } from '../../examples/app/ui/click-history';

const create = (): ClickHistory =>
    document.body.appendChild(new ClickHistory());

const linesOf = (history: ClickHistory): string[] =>
    [...history.querySelectorAll('li')].map((item) => item.textContent ?? '');

afterEach(() => {
    document.body.replaceChildren();
});

describe('the list of clicks of the app', () => {
    it('says there are no clicks until there is one', () => {
        expect(linesOf(create())).toEqual(['No clicks yet']);
    });

    it('puts the newest click first, and takes the notice away', () => {
        const history = create();

        history.addClick('-75.6972, 45.4215');
        history.addClick('-123.1207, 49.2827');

        expect(linesOf(history)).toEqual([
            '-123.1207, 49.2827',
            '-75.6972, 45.4215',
        ]);
    });

    it('keeps the clicks made before it was in the page', () => {
        const history = new ClickHistory();
        history.addClick('-75.6972, 45.4215');

        document.body.append(history);

        expect(linesOf(history)).toEqual(['-75.6972, 45.4215']);
    });
});
